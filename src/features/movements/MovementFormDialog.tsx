import { type ReactNode, useRef, useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { TextField } from "../../shared/ui/TextField";
import { useResource } from "../account/useResource";
import { ApiError } from "../auth/api";
import { useSession } from "../auth/SessionContext";
import { type Category, type CategoryType, inDisplayOrder } from "../categories/rules";
import type { PaymentMethod } from "../payment-methods/types";
import {
  AmountField,
  amountProblem,
  CategoryPicker,
  DateField,
  dateProblem,
  MethodField,
  NoteField,
  TagField,
  TypeSelector,
  tagsOf,
} from "./formFields";
import { lastMethod, rememberMethod } from "./lastMethod";
import { amountText, evaluate, resolve } from "./money";
import styles from "./movements.module.css";
import { dayFromNow, dayOf, type Movement, monthRange, occurredOn } from "./rules";

const t = texts.movements.form;

type Props = {
  familyId: string;
  currency: string;
  /** Sin movimiento es un alta. */
  movement?: Movement;
  /** El que se editaba ya no existe. */
  onGone?: () => void;
  onClose: () => void;
  onSaved: (occurredOn: string) => void;
  onStale: () => void;
  /** Con qué empieza un alta abierta desde una categoría. */
  initial?: { type: CategoryType; categoryId: string };
  /** Un alta de algo propuesto: empieza con sus datos y la fecha de hoy. */
  proposal?: Proposed;
  /** Lo que ya se había escrito al volver desde «Transferencia». */
  draft?: Draft;
  /** Solo en un alta de quien tiene dos familias. */
  onTransfer?: (draft: Draft) => void;
  /** Revisar una sugerencia: se guarda confirmándola en lugar de crear. */
  review?: Review;
};

type Proposed = {
  type: CategoryType;
  amount: string;
  concept: string;
  categoryId: string;
  tagId: string;
  /** Si ya no está activo queda vacío: no se propone otro. */
  methodId: string;
};

export type Review = {
  initial: Draft & { categoryId: string; tagId: string; methodId: string };
  /** Se propone si no hay un último usado. */
  defaultMethodId?: string | null;
  header: ReactNode;
  footer: ReactNode;
  aside?: ReactNode;
  /** El backend no duplica: se puede reintentar sin comprobar. */
  confirm: (body: Record<string, unknown>) => Promise<unknown>;
  /** Ya venció o se resolvió: devuelve `true` si lo era. */
  failedAsGone: (failure: unknown) => boolean;
};

/** Lo común a un movimiento y a una transferencia. */
export type Draft = {
  type: CategoryType;
  amount: string;
  concept: string;
  date: string;
  note: string;
};

type Errors = Partial<
  Record<"amount" | "concept" | "category" | "tag" | "method" | "date", string>
>;

// el backend usa dos prefijos: se compara por el final
const REJECTIONS: [string, keyof Errors, string][] = [
  [".CATEGORY_NOT_ACTIVE", "category", t.categoryGone],
  [".CATEGORY_NOT_FOUND", "category", t.categoryGone],
  [".TAG_NOT_ACTIVE", "tag", t.tagGone],
  [".TAG_DOES_NOT_BELONG_TO_CATEGORY", "tag", t.tagGone],
  [".PAYMENT_METHOD_NOT_ACTIVE", "method", t.methodGone],
  [".PAYMENT_METHOD_NOT_FOUND", "method", t.methodGone],
  [".FUTURE_TRANSACTION_DATE", "date", t.futureDate],
];

export function MovementFormDialog(props: Props) {
  const { familyId, movement, onClose, onSaved, onStale, onGone, draft, onTransfer, review } =
    props;
  // si se vuelve de «Transferencia», manda lo escrito
  const initial = draft ? undefined : props.initial;
  // al editar, la moneda es la del movimiento
  const currency = movement?.amount.currency ?? props.currency;
  const { session, state } = useSession();
  const userId = state.status === "signedIn" ? state.userId : "";
  const methods = useResource<PaymentMethod[]>(
    `/api/families/${familyId}/payment-methods?includeDeprecated=true`,
  );
  const categories = useResource<Category[]>(
    `/api/families/${familyId}/categories?includeDeprecated=true`,
  );
  const today = dayFromNow(0);
  // lo que ya está guardado: cambia si al editar solo se guarda una parte
  const [saved, setSaved] = useState(
    () =>
      review?.initial ??
      (props.proposal && { ...props.proposal, date: today, note: "" }) ?? {
        type: movement?.type ?? initial?.type ?? ("EXPENSE" as CategoryType),
        amount: movement ? amountText(movement.amount.amount, currency) : "",
        concept: movement?.title ?? "",
        categoryId: movement?.categoryId ?? initial?.categoryId ?? "",
        tagId: movement?.tagId ?? "",
        methodId: movement?.paymentMethodId ?? "",
        date: movement ? dayOf(movement.occurredOn) : today,
        note: movement?.note ?? "",
      },
  );
  const [type, setType] = useState<CategoryType>(draft?.type ?? saved.type);
  const [amount, setAmount] = useState(draft?.amount ?? saved.amount);
  const [concept, setConcept] = useState(draft?.concept ?? saved.concept);
  const [categoryId, setCategoryId] = useState(saved.categoryId);
  const [tagId, setTagId] = useState(saved.tagId);
  const [chosenMethod, setChosenMethod] = useState<string>();
  const [date, setDate] = useState(draft?.date ?? saved.date);
  const [note, setNote] = useState(draft?.note ?? saved.note);
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  // desde cuándo hay un alta sin respuesta: pudo haberse guardado
  const unanswered = useRef<number>(undefined);

  const all = inDisplayOrder(categories.data ?? []);
  // lo archivado que el movimiento ya tenía se puede conservar
  const offered = all.filter(
    (one) => one.type === type && (one.status === "ACTIVE" || one.id === movement?.categoryId),
  );
  const tags = tagsOf(
    offered.find((one) => one.id === categoryId),
    movement?.tagId,
  );
  const active =
    methods.data?.filter(
      ({ id, status }) => status === "ACTIVE" || id === movement?.paymentMethodId,
    ) ?? [];
  const remembered = lastMethod(userId, familyId);
  const proposed =
    [remembered, review?.defaultMethodId].find((id) => active.some((one) => one.id === id)) ?? "";
  const methodId = chosenMethod ?? (movement || props.proposal ? saved.methodId : proposed);
  const dirty =
    amount !== saved.amount ||
    concept !== saved.concept ||
    categoryId !== saved.categoryId ||
    tagId !== saved.tagId ||
    note !== saved.note ||
    date !== saved.date ||
    (chosenMethod !== undefined && chosenMethod !== saved.methodId);

  const clear = (field: keyof Errors) => setErrors((now) => ({ ...now, [field]: undefined }));
  const finishAmount = () => setAmount((now) => resolve(now, currency) ?? now);

  async function save() {
    const value = evaluate(amount, currency);
    const found: Errors = {
      amount: amountProblem(value),
      concept: concept.trim() ? undefined : t.conceptRequired,
      category: offered.some((one) => one.id === categoryId) ? undefined : t.categoryRequired,
      method: active.some((one) => one.id === methodId) ? undefined : t.methodRequired,
      date: dateProblem(date),
    };
    setErrors(found);
    finishAmount();
    if (Object.values(found).some(Boolean) || typeof value !== "number") return;
    if (movement) return saveChanges(movement.id, value);

    const body = {
      amount: value,
      currency,
      categoryId,
      ...(tags.some((tag) => tag.id === tagId) && { tagId }),
      paymentMethodId: methodId,
      title: concept.trim(),
      ...(note.trim() && { note: note.trim() }),
      occurredOn: occurredOn(date),
    };
    const done = () => {
      rememberMethod(userId, familyId, methodId);
      onSaved(body.occurredOn);
    };

    setBusy(true);
    setError(undefined);
    if (review) {
      try {
        // la etiqueta va siempre: sin ella se quedaría la sugerida
        await review.confirm({ ...body, tagId: body.tagId ?? null });
        done();
      } catch (failure) {
        if (!review.failedAsGone(failure)) reject(failure);
      }
      return;
    }
    const base = `/api/families/${familyId}/items`;
    try {
      if (unanswered.current) {
        const query = new URLSearchParams(monthRange(date.slice(0, 7)));
        const month = (await session.request(`${base}?${query}`)) as (Movement & {
          paymentMethodId?: string;
        })[];
        // con margen por si el reloj del navegador no coincide con el del backend
        const since = unanswered.current - 5 * 60_000;
        const saved = month.some(
          (one) =>
            one.recordedBy === userId &&
            one.title === body.title &&
            one.amount.amount === body.amount &&
            one.categoryId === body.categoryId &&
            one.paymentMethodId === body.paymentMethodId &&
            Date.parse(one.createdAt) >= since,
        );
        if (saved) return done();
      }
      const started = Date.now();
      try {
        await session.request(base, { method: "POST", body });
      } catch (failure) {
        // sin respuesta clara del backend no se sabe si se guardó
        if (failure instanceof ApiError && failure.kind !== "api") unanswered.current ??= started;
        throw failure;
      }
      done();
    } catch (failure) {
      setBusy(false);
      const code = errorCode(failure);
      const rejection = REJECTIONS.find(([end]) => code.endsWith(end));
      if (rejection) {
        setErrors({ [rejection[1]]: rejection[2] });
        methods.reload();
        categories.reload();
      } else {
        setError(problemText(failure));
        if (unanswered.current) onStale();
      }
    }
  }

  const reject = (failure: unknown, prefix = "") => {
    setBusy(false);
    const code = errorCode(failure);
    if (code.endsWith(".FINANCIAL_ITEM_NOT_FOUND")) return onGone?.();
    const rejection = REJECTIONS.find(([end]) => code.endsWith(end));
    if (rejection) {
      setErrors({ [rejection[1]]: rejection[2] });
      methods.reload();
      categories.reload();
      if (prefix) setError(prefix);
    } else setError([prefix, problemText(failure)].filter(Boolean).join(" "));
  };

  // solo lo modificado; la categoría va por su propia ruta
  async function saveChanges(itemId: string, value: number) {
    const path = `/api/families/${familyId}/items/${itemId}`;
    const before = evaluate(saved.amount, currency);
    const tag = tags.some((one) => one.id === tagId) ? tagId : "";
    const data = {
      ...(value !== before && { amount: value, currency }),
      ...(concept.trim() !== saved.concept && { title: concept.trim() }),
      ...(note.trim() !== saved.note && { note: note.trim() || null }),
      ...(date !== saved.date && { occurredOn: occurredOn(date) }),
      ...(methodId !== saved.methodId && { paymentMethodId: methodId }),
    };
    const reclassify = categoryId !== saved.categoryId || tag !== saved.tagId;
    const hasData = Object.keys(data).length > 0;
    if (!hasData && !reclassify) return onClose();

    setBusy(true);
    setError(undefined);
    let dataSaved = false;
    try {
      if (hasData) {
        await session.request(path, { method: "PATCH", body: data });
        dataSaved = true;
        setSaved((now) => ({
          ...now,
          amount: amountText(value, currency),
          concept: concept.trim(),
          note: note.trim(),
          date,
          methodId,
        }));
        setConcept((now) => now.trim());
        setNote((now) => now.trim());
      }
      if (reclassify) {
        await session.request(`${path}/category`, {
          method: "PATCH",
          body: { newCategoryId: categoryId, newTagId: tag || null },
        });
      }
      onSaved(occurredOn(date));
    } catch (failure) {
      reject(failure, dataSaved && reclassify ? t.partial : "");
      // lo que sí se guardó tiene que verse
      if (dataSaved) onStale();
    }
  }

  return (
    <FormDialog
      title={review ? texts.ai.review.title : movement ? t.editTitle : t.create}
      submitLabel={review && texts.ai.review.confirm}
      cancelLabel={review && texts.ai.review.close}
      aside={review?.aside}
      dirty={dirty}
      busy={busy}
      error={error}
      onSubmit={save}
      onClose={onClose}
    >
      {review?.header}
      {!movement && (
        <TypeSelector
          value={type}
          transfer={!!onTransfer}
          onChange={(kind) => {
            if (kind === "TRANSFER") return onTransfer?.({ type, amount, concept, date, note });
            setType(kind);
            setCategoryId("");
            setTagId("");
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
        label={t.concept}
        value={concept}
        maxLength={100}
        autoComplete="off"
        error={errors.concept}
        onChange={(event) => {
          setConcept(event.target.value);
          clear("concept");
        }}
      />
      <CategoryPicker
        all={all}
        offered={offered}
        value={categoryId}
        empty={categories.data && t.noCategories}
        error={errors.category}
        onChange={(value) => {
          setCategoryId(value);
          setTagId("");
          clear("category");
        }}
      />
      {!categories.data && categories.failed && (
        <button type="button" className={styles.action} onClick={categories.reload}>
          {texts.auth.retry}
        </button>
      )}
      <TagField
        tags={tags}
        value={tagId}
        error={errors.tag}
        onChange={(value) => {
          setTagId(value);
          clear("tag");
        }}
      />
      <MethodField
        methods={active}
        value={methodId}
        error={errors.method}
        onRetry={!methods.data && methods.failed ? methods.reload : undefined}
        onChange={(value) => {
          setChosenMethod(value);
          clear("method");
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
      {review?.footer}
    </FormDialog>
  );
}
