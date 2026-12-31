import { useContext, useEffect, useId, useRef } from "react";
import { Link } from "react-router";
import { texts } from "../../shared/i18n/es";
import { SubtitleContext } from "../../shared/ui/SubtitleContext";
import { useFamilies } from "../account/FamiliesContext";
import { useResource } from "../account/useResource";
import type { Usage } from "../ai/rules";
import { formatMoney } from "../movements/money";
import movementStyles from "../movements/movements.module.css";
import styles from "./assistant.module.css";
import { type Fact, useConversation } from "./Conversation";

const t = texts.assistant;
const MAX_QUESTION = 500;
const when = new Intl.DateTimeFormat("es", { dateStyle: "long", timeStyle: "short" });
const decimal = new Intl.NumberFormat("es", { maximumFractionDigits: 1 });

export function AssistantPage() {
  const { active } = useFamilies();
  const subtitle = useContext(SubtitleContext);

  return (
    <>
      <p>
        <Link to="/ia" className={styles.back}>
          ‹ {texts.sections.ai}
        </Link>
      </p>
      <h1>{t.title}</h1>
      {subtitle && <p>{subtitle}</p>}
      {active && <Chat key={active.familyId} familyId={active.familyId} />}
    </>
  );
}

function Chat({ familyId }: { familyId: string }) {
  const { messages, draft, setDraft, sending, problem, ask, restart } = useConversation();
  const usage = useResource<Usage>(`/api/families/${familyId}/ai-usage`);
  const id = useId();
  const end = useRef<HTMLDivElement>(null);
  const answered = messages.filter((one) => one.answer).length;

  // cada respuesta gasta, y un rechazo por cuota dice que ya no queda
  const reload = usage.reload;
  useEffect(() => {
    if (answered > 0 || problem?.quota) reload();
  }, [answered, problem, reload]);

  // la vista sigue al último mensaje
  // biome-ignore lint/correctness/useExhaustiveDependencies: cuando cambia la conversación
  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "nearest" });
  }, [messages.length, answered]);

  const exhausted = usage.data?.remaining === 0;
  const tooLong = draft.length > MAX_QUESTION;
  const ready = !!draft.trim() && !tooLong && !sending && !exhausted;
  const submit = () => {
    if (ready) ask(draft.trim());
  };

  return (
    <div className={styles.chat}>
      {messages.length > 0 && (
        <button
          type="button"
          className={`${movementStyles.action} ${styles.restart}`}
          onClick={restart}
        >
          {t.restart}
        </button>
      )}
      {messages.length === 0 && (
        <div className={styles.intro}>
          <p>{t.intro}</p>
          <ul>
            {t.examples.map((example) => (
              <li key={example}>
                <button
                  type="button"
                  className={movementStyles.action}
                  onClick={() => setDraft(example)}
                >
                  {example}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {/* `log` anuncia lo que se va añadiendo */}
      <div role="log" aria-label={t.conversation} className={styles.log}>
        {messages.map((one) => (
          <div key={one.id} className={styles.turn}>
            <p className={styles.mine}>
              <strong>{t.you}</strong>
              <span>{one.question}</span>
            </p>
            {one.answer ? (
              <div className={styles.theirs}>
                <strong>{t.assistant}</strong>
                <p>{one.answer.text}</p>
                {one.answer.facts.length > 0 && <Facts facts={one.answer.facts} />}
              </div>
            ) : (
              <p className={styles.theirs}>{t.thinking}</p>
            )}
          </div>
        ))}
        <div ref={end} />
      </div>

      {problem?.message && (
        <div role="alert">
          <p>{problem.message}</p>
          <button
            type="button"
            className={movementStyles.action}
            disabled={!ready}
            onClick={submit}
          >
            {texts.auth.retry}
          </button>
        </div>
      )}
      {usage.data && (
        <p className={styles.hint}>
          {t.usage(usage.data.remaining, usage.data.limit)}{" "}
          {texts.ai.renews(when.format(new Date(usage.data.resetsAt)))}
        </p>
      )}
      {exhausted && <p role="status">{t.noQuota}</p>}

      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label htmlFor={id}>{t.question}</label>
        <textarea
          id={id}
          rows={2}
          value={draft}
          aria-invalid={tooLong}
          aria-describedby={`${id}-count ${id}-privacy`}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            // con un teclado de composición, Enter confirma la palabra y no envía
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            submit();
          }}
        />
        <p id={`${id}-count`} className={styles.hint}>
          {texts.ai.count(draft.length)}
          {tooLong && (
            <>
              {" · "}
              <strong>{t.tooLong}</strong>
            </>
          )}
        </p>
        <p id={`${id}-privacy`} className={styles.hint}>
          {t.privacy}
        </p>
        <button type="submit" className={movementStyles.create} disabled={!ready}>
          {t.send}
        </button>
      </form>
    </div>
  );
}

function Facts({ facts }: { facts: Fact[] }) {
  return (
    <ul className={styles.facts}>
      {facts.map(({ label, amount, limit, percentage }) => (
        <li key={`${label}-${amount.currency}-${amount.amount}`}>
          <span>{label}</span>
          <span>
            <strong>{formatMoney(amount.amount, amount.currency)}</strong>
            {limit && ` ${t.ofLimit(formatMoney(limit.amount, limit.currency))}`}
            {percentage != null && ` · ${decimal.format(percentage)} %`}
          </span>
        </li>
      ))}
    </ul>
  );
}
