import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { TextField } from "../../shared/ui/TextField";
import { type Family, useFamilies } from "../account/FamiliesContext";
import { useResource } from "../account/useResource";
import { ApiError } from "../auth/api";
import { useSession } from "../auth/SessionContext";
import { type Category, inDisplayOrder } from "../categories/rules";
import type { PaymentMethod } from "../payment-methods/types";
import {
  AmountField,
  amountProblem,
  CategoryPicker,
  DateField,
  dateProblem,
  FieldProblem,
  type Kind,
  MethodField,
  NoteField,
  TagField,
  TypeSelector,
  tagsOf,
} from "./formFields";
import { lastMethod } from "./lastMethod";
import type { Draft } from "./MovementFormDialog";
import { amountText, evaluate, resolve } from "./money";
import styles from "./movements.module.css";
import { dayFromNow, dayOf, type Movement, occurredOn } from "./rules";

const t = texts.movements.transfer;
const f = texts.movements.form;

type Transfer = { id: string; own: Movement; counterpart: Movement };

type Props = {
  familyId: string;
  currency: string;
  /** Sin él es un alta. */
  transferId?: string;
  draft?: Draft;
  /** Un alta que empieza con los datos de esta y la fecha de hoy. */
  copyOf?: string;
  onType?: (type: "EXPENSE" | "INCOME", draft: Draft) => void;
  onClose: () => void;
  onSaved: (occurredOn: string) => void;
  onStale: () => void;
  onGone?: () => void;
  /** Revisar una sugerencia: se guarda confirmándola en lugar de crear. */
  review?: TransferReview;
};

type Part = { categoryId: string; tagId?: string | null };

export type TransferReview = {
  initial: {
    direction: "OUT" | "IN";
    otherId: string;
    categoryId: string;
    tagId: string;
  };
  header: ReactNode;
  footer: ReactNode;
  /** La categoría de la otra familia en la última transferencia igual. */
  previous: (direction: "OUT" | "IN", otherId: string) => Promise<Part | undefined>;
  confirm: (body: Record<string, unknown>) => Promise<unknown>;
  failedAsGone: (failure: unknown) => boolean;
};

/** Al editar, primero se lee la transferencia entera: las dos partes. */
export function TransferFormDialog(props: Props) {
  if (!props.transferId && !props.copyOf) return <TransferForm {...props} />;
  return <LoadedTransfer {...props} />;
}

function LoadedTransfer(props: Props) {
  const { data, failed, reload } = useResource<Transfer>(
    `/api/families/${props.familyId}/transfers/${props.transferId ?? props.copyOf}`,
  );
  // se empieza con lo leído la primera vez: volver a la pestaña no pisa lo escrito
  const [first, setFirst] = useState(data);
  if (data && !first) setFirst(data);

  if (first) {
    if (props.transferId) return <TransferForm {...props} transfer={first} />;
    return <TransferForm {...props} source={first} />;
  }
  return (
    <FormDialog
      title={props.copyOf ? f.create : t.edit}
      dirty={false}
      busy={false}
      submitLabel={failed ? texts.auth.retry : null}
      onSubmit={reload}
      onClose={props.onClose}
    >
      <p role="status">{failed ? texts.movements.loadError : t.loading}</p>
    </FormDialog>
  );
}

type Side = { categoryId: string; tagId: string; methodId?: string };
type Errors = Partial<Record<string, string>>;

const sideOf = (movement?: Movement): Side => ({
  categoryId: movement?.categoryId ?? "",
  tagId: movement?.tagId ?? "",
  methodId: movement?.paymentMethodId ?? undefined,
});

const eligibleIn = (currency: string) => (one: Family) =>
  (one.defaultCurrency ?? "CLP") === currency;

/** Con qué empieza el alta de una transferencia que se repite. */
function copied({ own, counterpart }: Transfer, currency: string, others: Family[], today: string) {
  const otherId =
    others
      .filter(eligibleIn(currency))
      .find((one) => one.familyId === own.transfer?.counterpartFamilyId)?.familyId ?? "";
  // sin medio no se propone otro
  const side = (movement: Movement) => ({
    ...sideOf(movement),
    methodId: movement.paymentMethodId ?? "",
  });
  return {
    amount: own.amount.currency === currency ? amountText(own.amount.amount, currency) : "",
    concept: own.title,
    date: today,
    note: own.note ?? "",
    own: side(own),
    counterpart: otherId ? side(counterpart) : sideOf(),
    otherId,
  };
}

/** La parte de una familia: sus categorías, sus medios y lo elegido en ellos. */
function useSide(familyId: string, original?: Movement) {
  const { state } = useSession();
  const userId = state.status === "signedIn" ? state.userId : "";
  const categories = useResource<Category[]>(
    `/api/families/${familyId}/categories?includeDeprecated=true`,
  );
  const methods = useResource<PaymentMethod[]>(
    `/api/families/${familyId}/payment-methods?includeDeprecated=true`,
  );
  const active =
    methods.data?.filter(
      ({ id, status }) => status === "ACTIVE" || id === original?.paymentMethodId,
    ) ?? [];
  // como la app: el llamado «Transferencia» y, si no, el último usado
  const proposed =
    active.find(({ name }) => name.trim().toLowerCase() === "transferencia") ??
    active.find(({ id }) => id === lastMethod(userId, familyId));

  return { all: inDisplayOrder(categories.data ?? []), categories, methods, active, proposed };
}

type SideData = ReturnType<typeof useSide>;

type OtherProps = {
  familyId: string;
  original?: Movement;
  /** Para validar y enviar lo de esta familia al guardar. */
  onData: (data: SideData) => void;
  children: (data: SideData) => ReactNode;
};

function OtherSide({ familyId, original, onData, children }: OtherProps) {
  const data = useSide(familyId, original);
  const { categories, methods } = data;
  const latest = useRef(data);
  latest.current = data;
  // biome-ignore lint/correctness/useExhaustiveDependencies: se publica al llegar datos nuevos
  useEffect(() => onData(latest.current), [categories.data, methods.data, onData]);
  return children(data);
}

type SideProps = {
  family: Family;
  sends: boolean;
  data: SideData;
  value: Side;
  methodId: string;
  original?: Movement;
  errors: { category?: string; tag?: string; method?: string };
  onChange: (next: Side) => void;
};

function SideFields({
  family,
  sends,
  data,
  value,
  methodId,
  original,
  errors,
  onChange,
}: SideProps) {
  const offered = data.all.filter(
    (one) =>
      one.type === (sends ? "EXPENSE" : "INCOME") &&
      (one.status === "ACTIVE" || one.id === original?.categoryId),
  );
  const category = offered.find((one) => one.id === value.categoryId);

  return (
    <fieldset className={styles.side}>
      <legend>{sends ? t.from(family.name) : t.into(family.name)}</legend>
      <CategoryPicker
        all={data.all}
        offered={offered}
        value={value.categoryId}
        empty={data.categories.data && t.noCategories(family.name)}
        error={errors.category}
        onChange={(categoryId) => onChange({ ...value, categoryId, tagId: "" })}
      />
      <TagField
        tags={tagsOf(category, original?.tagId)}
        value={value.tagId}
        error={errors.tag}
        onChange={(tagId) => onChange({ ...value, tagId })}
      />
      {data.methods.data && data.active.length === 0 && <p>{t.noMethods(family.name)}</p>}
      <MethodField
        methods={data.active}
        value={methodId}
        error={errors.method}
        onRetry={!data.methods.data && data.methods.failed ? data.methods.reload : undefined}
        onChange={(next) => onChange({ ...value, methodId: next })}
      />
    </fieldset>
  );
}

function TransferForm(props: Props & { transfer?: Transfer; source?: Transfer }) {
  const { familyId, currency, transfer, draft, onType, onClose, onSaved, onStale, onGone } = props;
  const { review, source } = props;
  const { session } = useSession();
  const { families = [] } = useFamilies();
  const own = families.find((one) => one.familyId === familyId);
  const others = families.filter((one) => one.familyId !== familyId);
  const today = dayFromNow(0);
  const id = useId();
  // el mismo en cada reintento: el backend no crea dos
  const [newId] = useState(() => crypto.randomUUID());

  const first = transfer?.own;
  const [saved, setSaved] = useState(() => {
    if (source) return copied(source, currency, others, today);
    return {
      amount: first ? amountText(first.amount.amount, currency) : "",
      concept: first?.title ?? "",
      date: first ? dayOf(first.occurredOn) : today,
      note: first?.note ?? "",
      own: review
        ? { ...sideOf(), categoryId: review.initial.categoryId, tagId: review.initial.tagId }
        : sideOf(transfer?.own),
      counterpart: sideOf(transfer?.counterpart),
      otherId: first?.transfer?.counterpartFamilyId ?? review?.initial.otherId ?? "",
    };
  });
  const [amount, setAmount] = useState(draft?.amount ?? saved.amount);
  const [concept, setConcept] = useState(draft?.concept ?? saved.concept);
  const [date, setDate] = useState(draft?.date ?? saved.date);
  const [note, setNote] = useState(draft?.note ?? saved.note);
  const [direction, setDirection] = useState(
    first?.transfer?.direction ?? review?.initial.direction ?? "OUT",
  );
  const [otherId, setOtherId] = useState(saved.otherId);
  const [mine, setMine] = useState<Side>(saved.own);
  const [theirs, setTheirs] = useState<Side>(saved.counterpart);
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const other = others.find((one) => one.familyId === otherId);
  const eligible = eligibleIn(currency);
  const clear = (field: string) => setErrors((now) => ({ ...now, [field]: undefined }));
  // la otra familia solo se pide cuando se ha elegido
  const ownSide = useSide(familyId, transfer?.own);
  const [otherSide, setOtherSide] = useState<SideData>();

  const out = direction === "OUT";
  const dirty =
    !!(amount !== saved.amount || concept !== saved.concept || note !== saved.note) ||
    date !== saved.date ||
    JSON.stringify([mine, theirs]) !== JSON.stringify([saved.own, saved.counterpart]) ||
    (!transfer && otherId !== saved.otherId);

  // en una revisión, la otra parte se propone como la última vez, sin pisar lo elegido
  const otherCategories = otherSide?.categories.data;
  const previous = useRef(review?.previous);
  previous.current = review?.previous;
  useEffect(() => {
    if (!otherId || !otherCategories) return;
    let current = true;
    void previous.current?.(direction, otherId).then((part) => {
      const category = otherCategories.find(
        (one) => one.id === part?.categoryId && one.status === "ACTIVE",
      );
      if (!current || !category) return;
      const tag = category.tags.find((one) => one.id === part?.tagId && one.status === "ACTIVE");
      const proposed = { categoryId: category.id, tagId: tag?.id ?? "" };
      setTheirs((side) => (side.categoryId ? side : { ...side, ...proposed }));
      // lo propuesto no cuenta como un cambio de la persona
      setSaved((now) => ({ ...now, counterpart: { ...now.counterpart, ...proposed } }));
    });
    return () => {
      current = false;
    };
  }, [direction, otherId, otherCategories]);

  // lo que se enviaría de una parte, con el medio propuesto si no se ha elegido otro
  const chosen = (side: Side, data: SideData | undefined, keep?: Movement) => {
    const category = data?.all.find((one) => one.id === side.categoryId);
    const tag = tagsOf(category, keep?.tagId).some((one) => one.id === side.tagId);
    const methodId = side.methodId ?? data?.proposed?.id ?? "";
    // lo copiado que ya está archivado queda vacío
    const archived = !!source && category?.status === "DEPRECATED";
    const gone =
      !!source && !!data?.methods.data && !data.active.some((one) => one.id === methodId);
    return {
      categoryId: archived ? "" : (category?.id ?? side.categoryId),
      tagId: tag && !archived ? side.tagId : category ? "" : side.tagId,
      methodId: gone ? "" : methodId,
    };
  };

  async function save() {
    const value = evaluate(amount, currency);
    const a = chosen(mine, ownSide, transfer?.own);
    const b = chosen(theirs, otherSide, transfer?.counterpart);
    const found: Errors = {
      family: transfer || (other && eligible(other)) ? undefined : t.familyRequired,
      amount: amountProblem(value),
      concept: concept.trim() ? undefined : f.conceptRequired,
      date: dateProblem(date),
      ownCategory: a.categoryId ? undefined : t.categoryRequired(own?.name ?? ""),
      ownMethod: a.methodId ? undefined : t.methodRequired(own?.name ?? ""),
      otherCategory: !other || b.categoryId ? undefined : t.categoryRequired(other.name),
      otherMethod: !other || b.methodId ? undefined : t.methodRequired(other.name),
    };
    setErrors(found);
    setAmount((now) => resolve(now, currency) ?? now);
    if (Object.values(found).some(Boolean) || typeof value !== "number") return;

    const base = `/api/families/${familyId}/transfers`;
    let request: () => Promise<unknown>;
    if (review) {
      const body = {
        amount: value,
        currency,
        categoryId: a.categoryId,
        tagId: a.tagId || null,
        paymentMethodId: a.methodId,
        title: concept.trim(),
        ...(note.trim() && { note: note.trim() }),
        occurredOn: occurredOn(date),
        transfer: {
          direction,
          counterpartFamilyId: otherId,
          counterpart: {
            categoryId: b.categoryId,
            tagId: b.tagId || null,
            paymentMethodId: b.methodId,
          },
        },
      };
      request = () => review.confirm(body);
    } else if (transfer) {
      const part = (now: ReturnType<typeof chosen>, before: Side) => {
        const changes = {
          ...((now.categoryId !== before.categoryId || now.tagId !== before.tagId) && {
            categoryId: now.categoryId,
            tagId: now.tagId || null,
          }),
          ...(now.methodId !== before.methodId && { paymentMethodId: now.methodId }),
        };
        return Object.keys(changes).length > 0 ? changes : undefined;
      };
      const ownChanges = part(a, saved.own);
      const otherChanges = part(b, saved.counterpart);
      const body = {
        ...(value !== evaluate(saved.amount, currency) && { amount: value, currency }),
        ...(concept.trim() !== saved.concept && { title: concept.trim() }),
        ...(note.trim() !== saved.note && { note: note.trim() || null }),
        ...(date !== saved.date && { occurredOn: occurredOn(date) }),
        ...(ownChanges && { own: ownChanges }),
        ...(otherChanges && { counterpart: otherChanges }),
      };
      if (Object.keys(body).length === 0) return onClose();
      request = () => session.request(`${base}/${transfer.id}`, { method: "PATCH", body });
    } else {
      const part = (now: ReturnType<typeof chosen>) => ({
        categoryId: now.categoryId,
        ...(now.tagId && { tagId: now.tagId }),
        paymentMethodId: now.methodId,
      });
      const body = {
        id: newId,
        direction,
        counterpartFamilyId: otherId,
        amount: value,
        currency,
        title: concept.trim(),
        ...(note.trim() && { note: note.trim() }),
        occurredOn: occurredOn(date),
        own: part(a),
        counterpart: part(b),
      };
      request = () => session.request(base, { method: "POST", body });
    }

    setBusy(true);
    setError(undefined);
    try {
      await request();
      onSaved(occurredOn(date));
    } catch (failure) {
      setBusy(false);
      if (!review?.failedAsGone(failure)) reject(failure);
    }
  }

  function reject(failure: unknown) {
    const code = errorCode(failure);
    const theirSide = failure instanceof ApiError && failure.side === "COUNTERPART";
    const prefix = theirSide ? "other" : "own";
    if (code.endsWith(".TRANSFER_NOT_FOUND")) return onGone?.();
    if (code.endsWith(".TRANSFER_ALREADY_EXISTS")) {
      setError(t.alreadySaved);
      return onStale();
    }
    if (code.endsWith(".COUNTERPART_FAMILY_NOT_ACCESSIBLE")) return setError(t.noAccess);
    if (code.includes(".CATEGORY_")) setErrors({ [`${prefix}Category`]: f.categoryGone });
    else if (code.includes(".TAG_")) setErrors({ [`${prefix}Tag`]: f.tagGone });
    else if (code.includes(".PAYMENT_METHOD_")) setErrors({ [`${prefix}Method`]: f.methodGone });
    else if (code.endsWith(".FUTURE_TRANSACTION_DATE")) setErrors({ date: f.futureDate });
    else return setError(problemText(failure));
    ownSide.categories.reload();
    ownSide.methods.reload();
    otherSide?.categories.reload();
    otherSide?.methods.reload();
  }

  const fields = (
    prefix: "own" | "other",
    family: Family,
    data: SideData,
    value: Side,
    change: (next: Side) => void,
    original?: Movement,
  ) => (
    <SideFields
      family={family}
      sends={(prefix === "own") === out}
      data={data}
      value={value}
      methodId={chosen(value, data).methodId}
      original={original}
      errors={{
        category: errors[`${prefix}Category`],
        tag: errors[`${prefix}Tag`],
        method: errors[`${prefix}Method`],
      }}
      onChange={(next) => {
        change(next);
        if (next.categoryId !== value.categoryId) clear(`${prefix}Category`);
        if (next.methodId !== value.methodId) clear(`${prefix}Method`);
      }}
    />
  );

  const draftNow = (type: "EXPENSE" | "INCOME"): Draft => ({ type, amount, concept, date, note });

  return (
    <FormDialog
      title={review ? texts.ai.review.title : transfer ? t.edit : f.create}
      dirty={dirty}
      busy={busy}
      error={error}
      submitLabel={review ? texts.ai.review.confirm : transfer ? undefined : t.save}
      cancelLabel={review && texts.ai.review.close}
      onSubmit={save}
      onClose={onClose}
    >
      {review?.header}
      {transfer ? (
        <p>{t.editHint}</p>
      ) : source ? null : (
        <TypeSelector
          value="TRANSFER"
          transfer
          onChange={(kind: Kind) => {
            if (kind !== "TRANSFER") onType?.(kind, draftNow(kind));
          }}
        />
      )}
      <AmountField
        value={amount}
        currency={currency}
        error={errors.amount}
        onChange={(value) => {
          setAmount(value);
          clear("amount");
        }}
      />
      <TextField
        label={f.concept}
        value={concept}
        maxLength={100}
        autoComplete="off"
        error={errors.concept}
        onChange={(event) => {
          setConcept(event.target.value);
          clear("concept");
        }}
      />
      <DateField
        value={date}
        error={errors.date}
        onChange={(value) => {
          setDate(value);
          clear("date");
        }}
      />
      <NoteField value={note} onChange={setNote} />

      {!transfer && (
        <div className={styles.field}>
          {others.every((one) => !eligible(one)) && <p>{t.noEligible(own?.name ?? "")}</p>}
          <label htmlFor={id}>{out ? t.destination : t.origin}</label>
          <select
            id={id}
            value={otherId}
            onChange={(event) => {
              setOtherId(event.target.value);
              // lo elegido en la familia anterior no vale en esta
              setTheirs(sideOf());
              setOtherSide(undefined);
              clear("family");
            }}
          >
            <option value="">{t.chooseFamily}</option>
            {others.map((one) => (
              <option key={one.familyId} value={one.familyId} disabled={!eligible(one)}>
                {eligible(one) ? one.name : t.otherCurrency(one.name, one.defaultCurrency ?? "")}
              </option>
            ))}
          </select>
          <FieldProblem text={errors.family} />
          <button
            type="button"
            className={styles.action}
            onClick={() => {
              setDirection(out ? "IN" : "OUT");
              // las categorías de gasto y de ingreso cambian de lado
              setMine((side) => ({ ...side, categoryId: "", tagId: "" }));
              setTheirs((side) => ({ ...side, categoryId: "", tagId: "" }));
            }}
          >
            {t.invert}
          </button>
        </div>
      )}

      {own && fields("own", own, ownSide, mine, setMine, transfer?.own)}
      {other && (
        <OtherSide
          key={other.familyId}
          familyId={other.familyId}
          original={transfer?.counterpart}
          onData={setOtherSide}
        >
          {(data) => fields("other", other, data, theirs, setTheirs, transfer?.counterpart)}
        </OtherSide>
      )}
      {other && <p>{t.privacy(own?.name ?? "", other.name)}</p>}
      {review?.footer}
    </FormDialog>
  );
}
