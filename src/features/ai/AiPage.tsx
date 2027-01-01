import { useContext, useEffect, useId, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { SubtitleContext } from "../../shared/ui/SubtitleContext";
import { useFamilies } from "../account/FamiliesContext";
import { useResource } from "../account/useResource";
import { ASSISTANT_PATH } from "../assistant/paths";
import { useSession } from "../auth/SessionContext";
import { formatMoney } from "../movements/money";
import movementStyles from "../movements/movements.module.css";
import { NewMovement } from "../movements/NewMovement";
import { Proposals } from "../proposals/Proposals";
import styles from "./ai.module.css";
import { DiscardDialog } from "./DiscardDialog";
import { MonthHighlights } from "./MonthHighlights";
import { type Image, Receipt } from "./Receipt";
import { Review } from "./Review";
import { MAX_TEXT, pendingOf, type Suggestion, timeLeft, type Usage } from "./rules";

const t = texts.ai;

const when = new Intl.DateTimeFormat("es", { dateStyle: "long", timeStyle: "short" });

export function AiPage() {
  const { active } = useFamilies();
  const subtitle = useContext(SubtitleContext);

  return (
    <>
      <h1>{texts.sections.ai}</h1>
      {subtitle && <p>{subtitle}</p>}
      {/* otra familia empieza sin lo escrito */}
      {active && (
        <Assistant
          key={active.familyId}
          familyId={active.familyId}
          currency={active.defaultCurrency ?? "CLP"}
        />
      )}
    </>
  );
}

function Assistant({ familyId, currency }: { familyId: string; currency: string }) {
  const { session } = useSession();
  const { families = [] } = useFamilies();
  const base = `/api/families/${familyId}`;
  const usage = useResource<Usage>(`${base}/ai-usage`);
  const suggestions = useResource<Suggestion[]>(`${base}/suggestions`);
  const [text, setText] = useState("");
  // qué se está enviando: una sola sugerencia a la vez
  const [sending, setSending] = useState<"text" | "receipt">();
  const [image, setImage] = useState<Image>();
  // de qué sugerencia es la imagen cargada
  const [imageFor, setImageFor] = useState<string>();
  const [error, setError] = useState<{ message: string; retry?: () => void }>();
  const [notice, setNotice] = useState<string>();
  // tras registrar algo se vuelven a calcular los destacados
  const [changes, setChanges] = useState(0);
  const saved = (message: string) => {
    setNotice(message);
    setChanges((count) => count + 1);
  };
  const [discarding, setDiscarding] = useState<string>();
  const mounted = useRef(true);
  const id = useId();
  // la revisión abierta está en la dirección; «atrás» la cierra el propio diálogo
  const [params, setParams] = useSearchParams();
  const openId = params.get("sugerencia");
  const [opened, setOpened] = useState<Suggestion>();
  // la lista puede no traer todavía la recién creada
  const found =
    suggestions.data?.find((one) => one.id === openId) ??
    (opened?.id === openId ? opened : undefined);
  if (found && opened?.id !== found.id) setOpened(found);
  // se conserva aunque desaparezca de la lista: al confirmar se sabrá por qué
  const reviewing = opened && opened.id === openId ? opened : undefined;

  const show = (next?: string) => setParams(next ? { sugerencia: next } : {}, { replace: true });
  const finish = (message?: string) => {
    show();
    setNotice(message);
    reload();
  };

  const missing = openId && !reviewing && suggestions.data && !suggestions.failed;
  // biome-ignore lint/correctness/useExhaustiveDependencies: solo al saberse que no se puede abrir
  useEffect(() => {
    if (!missing) return;
    show();
    setNotice(t.gone);
  }, [missing]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const url = image?.url;
  useEffect(() => {
    if (url) return () => URL.revokeObjectURL(url);
  }, [url]);

  // recargar o cerrar perdería lo escrito o la imagen
  const unsent = !!text.trim() || !!image;
  useEffect(() => {
    if (!unsent) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsent]);

  const exhausted = usage.data?.remaining === 0;
  const tooLong = text.length > MAX_TEXT;
  const free = !exhausted && !sending;
  const ready = !!text.trim() && !tooLong && free;
  const reload = () => {
    usage.reload();
    suggestions.reload();
  };

  async function ask(
    kind: "text" | "receipt",
    body: unknown,
    after: (created: Suggestion) => void,
  ) {
    setSending(kind);
    setError(undefined);
    setNotice(undefined);
    try {
      const created = (await session.request(`${base}/suggestions/${kind}`, {
        method: "POST",
        body,
      })) as Suggestion;
      if (!mounted.current) return;
      after(created);
      setOpened(created);
      show(created.id);
      reload();
    } catch (failure) {
      if (!mounted.current) return;
      const code = errorCode(failure);
      const known = [
        [".UNPARSEABLE_TEXT", t.unparseable],
        [".UNREADABLE_RECEIPT", t.receiptForm.unreadable],
        [".UNSUPPORTED_IMAGE_TYPE", t.receiptForm.unsupported],
      ].find(([end]) => code.endsWith(end as string));
      if (code.endsWith(".USAGE_LIMIT_EXCEEDED")) usage.reload();
      else if (known) {
        setError({ message: known[1] as string });
        usage.reload();
      } else {
        setError({ message: problemText(failure), retry: () => void ask(kind, body, after) });
      }
    } finally {
      if (mounted.current) setSending(undefined);
    }
  }

  const suggest = () => {
    // con otra familia, la IA puede proponer una transferencia
    const body = { rawText: text.trim(), ...(families.length > 1 && { supportsTransfers: true }) };
    return ask("text", body, () => setText(""));
  };
  const suggestFromReceipt = () => {
    if (!image) return;
    const form = new FormData();
    form.append("file", image.blob, "receipt.jpg");
    // la imagen se conserva: si se cierra o descarta la revisión, sigue ahí
    void ask("receipt", form, (created) => setImageFor(created.id));
  };

  const familyName = (other: string | null) =>
    families.find((one) => one.familyId === other)?.name ?? t.otherFamily;
  const nameOf = ({ transfer, merchantName, rawInput, title }: Suggestion) => {
    if (transfer) {
      const label = transfer.direction === "OUT" ? t.transferTo : t.transferFrom;
      return label(familyName(transfer.counterpartFamilyId));
    }
    return merchantName ? t.receipt(merchantName) : (rawInput ?? title ?? "");
  };
  const pending = suggestions.data && pendingOf(suggestions.data);

  return (
    <div className={styles.layout}>
      <div className={styles.side}>
        <MonthHighlights familyId={familyId} currency={currency} changes={changes} />
        <Proposals
          familyId={familyId}
          currency={currency}
          changes={changes}
          onSaved={(transfer) => saved(transfer ? texts.movements.transfer.saved : t.saved)}
        />
        <Link to={ASSISTANT_PATH} className={styles.ask}>
          {texts.assistant.open}
        </Link>
      </div>
      <div className={styles.page}>
        <form
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault();
            if (ready) void suggest();
          }}
        >
          <label htmlFor={id}>{t.text}</label>
          <textarea
            id={id}
            rows={3}
            value={text}
            placeholder={t.example}
            aria-invalid={tooLong}
            aria-describedby={`${id}-count ${id}-privacy`}
            onChange={(event) => setText(event.target.value)}
          />
          <p id={`${id}-count`} className={styles.hint}>
            {t.count(text.length)}
            {tooLong && (
              <>
                {" · "}
                <strong>{t.tooLong}</strong>
              </>
            )}
          </p>
          <p id={`${id}-privacy`} className={styles.hint}>
            {t.privacy}
            {families.length > 1 && ` ${t.privacyFamilies}`}
          </p>
          <button type="submit" className={movementStyles.create} disabled={!ready}>
            {sending === "text" ? t.suggesting : t.suggest}
          </button>
        </form>

        <Receipt
          image={image}
          onImage={(next) => {
            setImage(next);
            setImageFor(undefined);
          }}
          sending={sending === "receipt"}
          canSend={free}
          onSend={suggestFromReceipt}
        />

        {usage.data && (
          <p>
            {t.usage(usage.data.remaining, usage.data.limit)}{" "}
            {t.renews(when.format(new Date(usage.data.resetsAt)))}
          </p>
        )}
        {exhausted && (
          <div className={styles.form}>
            <p>{t.noQuota}</p>
            <NewMovement
              familyId={familyId}
              currency={currency}
              onSaved={() => saved(t.saved)}
              onStale={() => {}}
            />
          </div>
        )}
        {error && (
          <div role="alert">
            <p>{error.message}</p>
            {error.retry && (
              <button type="button" className={movementStyles.action} onClick={error.retry}>
                {texts.auth.retry}
              </button>
            )}
          </div>
        )}
        {notice && <p role="status">{notice}</p>}

        <section className={styles.form}>
          <h2 id={`${id}-pending`}>{t.pending}</h2>
          {!pending ? (
            suggestions.failed ? (
              <div role="alert">
                <p>{t.loadError}</p>
                <button
                  type="button"
                  className={movementStyles.action}
                  onClick={suggestions.reload}
                >
                  {texts.auth.retry}
                </button>
              </div>
            ) : (
              <p role="status">{t.loading}</p>
            )
          ) : pending.length === 0 ? (
            <p>{t.none}</p>
          ) : (
            <ul className={styles.list} aria-labelledby={`${id}-pending`}>
              {pending.map((one) => (
                <li key={one.id} aria-label={nameOf(one)}>
                  <span className={styles.name}>
                    <Link
                      to={{ search: `sugerencia=${one.id}` }}
                      replace
                      onClick={() => setNotice(undefined)}
                    >
                      {nameOf(one)}
                    </Link>
                    <small>{t.expires(timeLeft(one.expiresAt))}</small>
                  </span>
                  <span>{formatMoney(one.amount.amount, one.amount.currency)}</span>
                  <button
                    type="button"
                    className={movementStyles.action}
                    aria-label={t.discardOf(nameOf(one))}
                    onClick={(event) => {
                      event.currentTarget.focus();
                      setDiscarding(one.id);
                    }}
                  >
                    {t.discard}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {reviewing && (
          <Review
            key={reviewing.id}
            familyId={familyId}
            currency={currency}
            suggestion={reviewing}
            imageUrl={imageFor === reviewing.id ? image?.url : undefined}
            onClose={() => finish()}
            onSaved={(transfer) => {
              // la boleta ya es un movimiento
              if (imageFor === reviewing.id) setImage(undefined);
              finish(transfer ? texts.movements.transfer.saved : t.saved);
              setChanges((count) => count + 1);
            }}
            onDiscarded={() => finish()}
            onGone={() => finish(t.gone)}
          />
        )}

        {discarding && (
          <DiscardDialog
            path={`${base}/suggestions/${discarding}`}
            onClose={() => setDiscarding(undefined)}
            onDone={() => {
              setDiscarding(undefined);
              setNotice(undefined);
              suggestions.reload();
            }}
            onGone={() => {
              setDiscarding(undefined);
              setNotice(t.gone);
              suggestions.reload();
            }}
          />
        )}
      </div>
    </div>
  );
}
