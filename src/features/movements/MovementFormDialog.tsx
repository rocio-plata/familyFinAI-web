import { type FocusEvent, useId, useRef, useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { TextField } from "../../shared/ui/TextField";
import { useResource } from "../account/useResource";
import { ApiError } from "../auth/api";
import { useSession } from "../auth/SessionContext";
import { CategoryIcon } from "../categories/CategoryIcon";
import { type Category, type CategoryType, colorOf, inDisplayOrder } from "../categories/rules";
import type { PaymentMethod } from "../payment-methods/types";
import { lastMethod, rememberMethod } from "./lastMethod";
import { amountText, evaluate, filterAmount, formatMoney, isExpression, resolve } from "./money";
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
  const { familyId, movement, onClose, onSaved, onStale, onGone } = props;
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
  const [saved, setSaved] = useState(() => ({
    type: movement?.type ?? ("EXPENSE" as CategoryType),
    amount: movement ? amountText(movement.amount.amount, currency) : "",
    concept: movement?.title ?? "",
    categoryId: movement?.categoryId ?? "",
    tagId: movement?.tagId ?? "",
    methodId: movement?.paymentMethodId ?? "",
    date: movement ? dayOf(movement.occurredOn) : today,
    note: movement?.note ?? "",
  }));
  const [type, setType] = useState<CategoryType>(saved.type);
  const [amount, setAmount] = useState(saved.amount);
  const [concept, setConcept] = useState(saved.concept);
  const [categoryId, setCategoryId] = useState(saved.categoryId);
  const [tagId, setTagId] = useState(saved.tagId);
  const [chosenMethod, setChosenMethod] = useState<string>();
  const [date, setDate] = useState(saved.date);
  const [note, setNote] = useState(saved.note);
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  // desde cuándo hay un alta sin respuesta: pudo haberse guardado
  const unanswered = useRef<number>(undefined);
  const id = useId();

  const all = inDisplayOrder(categories.data ?? []);
  // lo archivado que el movimiento ya tenía se puede conservar
  const offered = all.filter(
    (one) => one.type === type && (one.status === "ACTIVE" || one.id === movement?.categoryId),
  );
  const tags = inDisplayOrder(offered.find((one) => one.id === categoryId)?.tags ?? []).filter(
    (tag) => tag.status === "ACTIVE" || tag.id === movement?.tagId,
  );
  const active =
    methods.data?.filter(
      ({ id, status }) => status === "ACTIVE" || id === movement?.paymentMethodId,
    ) ?? [];
  const remembered = lastMethod(userId, familyId);
  const proposed = active.some((one) => one.id === remembered) ? (remembered ?? "") : "";
  const methodId = chosenMethod ?? (movement ? saved.methodId : proposed);
  const result = isExpression(amount) ? evaluate(amount, currency) : undefined;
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
  const leaveAmount = (event: FocusEvent) => {
    // pulsar «+» o «−» no es salir del campo
    if (!event.relatedTarget?.hasAttribute("data-operator")) finishAmount();
  };

  async function save() {
    const value = evaluate(amount, currency);
    const found: Errors = {
      amount:
        value === "tooLarge"
          ? t.amountTooLarge
          : value === undefined || value <= 0
            ? t.amountRequired
            : undefined,
      concept: concept.trim() ? undefined : t.conceptRequired,
      category: offered.some((one) => one.id === categoryId) ? undefined : t.categoryRequired,
      method: active.some((one) => one.id === methodId) ? undefined : t.methodRequired,
      date: !date ? t.dateRequired : date > today ? t.futureDate : undefined,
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

  const problem = (field: keyof Errors) =>
    errors[field] && <p className={styles.fieldError}>{errors[field]}</p>;

  return (
    <FormDialog
      title={movement ? t.editTitle : t.create}
      dirty={dirty}
      busy={busy}
      error={error}
      onSubmit={save}
      onClose={onClose}
    >
      <fieldset className={styles.group} hidden={!!movement}>
        <legend className={styles.hidden}>{t.type}</legend>
        <div className={styles.filters}>
          {(["EXPENSE", "INCOME"] as const).map((value) => (
            <button
              key={value}
              type="button"
              className={styles.action}
              aria-pressed={type === value}
              onClick={() => {
                setType(value);
                setCategoryId("");
                setTagId("");
              }}
            >
              {value === "EXPENSE" ? t.expenseType : t.incomeType}
            </button>
          ))}
        </div>
      </fieldset>

      <TextField
        label={t.amount}
        value={amount}
        inputMode="decimal"
        autoComplete="off"
        error={errors.amount}
        onBlur={leaveAmount}
        onChange={(event) => {
          setAmount(filterAmount(event.target.value, currency));
          clear("amount");
        }}
      />
      <div className={styles.operators}>
        {(
          [
            ["+", t.add],
            ["−", t.subtract],
          ] as const
        ).map(([sign, label]) => (
          <button
            key={sign}
            type="button"
            data-operator
            className={styles.action}
            aria-label={label}
            onClick={() => setAmount((now) => filterAmount(now + sign, currency))}
          >
            {sign}
          </button>
        ))}
        <output>
          {typeof result === "number" &&
            `= ${result < 0 ? "-" : ""}${formatMoney(Math.abs(result), currency)}`}
        </output>
      </div>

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

      <fieldset className={styles.group}>
        <legend>{t.category}</legend>
        {categories.data && offered.length === 0 && <p>{t.noCategories}</p>}
        {!categories.data && categories.failed && (
          <button type="button" className={styles.action} onClick={categories.reload}>
            {texts.auth.retry}
          </button>
        )}
        <div className={styles.grid}>
          {offered.map((category) => (
            <label key={category.id} className={styles.choice}>
              <input
                type="radio"
                name="category"
                checked={categoryId === category.id}
                onChange={() => {
                  setCategoryId(category.id);
                  setTagId("");
                  clear("category");
                }}
              />
              <CategoryIcon icon={category.icon} color={colorOf(category, all)} />
              <span>{category.name}</span>
            </label>
          ))}
        </div>
        {problem("category")}
      </fieldset>

      {tags.length > 0 && (
        <div className={styles.field}>
          <label htmlFor={`${id}-tag`}>{t.tag}</label>
          <select
            id={`${id}-tag`}
            value={tagId}
            onChange={(event) => {
              setTagId(event.target.value);
              clear("tag");
            }}
          >
            <option value="">{t.noTag}</option>
            {tags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.name}
              </option>
            ))}
          </select>
          {problem("tag")}
        </div>
      )}

      <div className={styles.field}>
        <label htmlFor={`${id}-method`}>{t.method}</label>
        <select
          id={`${id}-method`}
          value={methodId}
          onChange={(event) => {
            setChosenMethod(event.target.value);
            clear("method");
          }}
        >
          <option value="">{t.chooseMethod}</option>
          {active.map((method) => (
            <option key={method.id} value={method.id}>
              {method.name}
            </option>
          ))}
        </select>
        {problem("method")}
        {!methods.data && methods.failed && (
          <button type="button" className={styles.action} onClick={methods.reload}>
            {texts.auth.retry}
          </button>
        )}
      </div>

      <div className={styles.field}>
        <label htmlFor={`${id}-date`}>{t.date}</label>
        <input
          id={`${id}-date`}
          type="date"
          value={date}
          max={today}
          onChange={(event) => {
            setDate(event.target.value);
            clear("date");
          }}
        />
        <div className={styles.filters}>
          {(
            [
              [today, t.today],
              [dayFromNow(-1), t.yesterday],
            ] as const
          ).map(([value, label]) => (
            <button
              key={label}
              type="button"
              className={styles.action}
              aria-pressed={date === value}
              onClick={() => {
                setDate(value);
                clear("date");
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {problem("date")}
      </div>

      <div className={styles.field}>
        <label htmlFor={`${id}-note`}>{t.note}</label>
        <textarea
          id={`${id}-note`}
          value={note}
          maxLength={500}
          rows={3}
          onChange={(event) => setNote(event.target.value)}
        />
      </div>
    </FormDialog>
  );
}
