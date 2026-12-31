import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { errorCode, problemText } from "../../shared/errors";
import { useFamilies } from "../account/FamiliesContext";
import { useSession } from "../auth/SessionContext";
import { recentTurns } from "./history";

type Money = { amount: number; currency: string };
export type Fact = {
  label: string;
  amount: Money;
  limit?: Money | null;
  percentage?: number | null;
};
export type Message = { id: number; question: string; answer?: { text: string; facts: Fact[] } };
type Problem = { message?: string; quota?: boolean; retry?: string };

type Conversation = {
  messages: Message[];
  draft: string;
  setDraft: (draft: string) => void;
  sending: boolean;
  problem?: Problem;
  ask: (question: string) => void;
  /** Borra la conversación; la respuesta en curso se ignora. */
  restart: () => void;
};

const ConversationContext = createContext<Conversation | null>(null);

// la del calendario de la persona, no la del servidor
const today = () => {
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
};

/** La conversación con el Asistente: solo en memoria y de la familia activa. */
export function ConversationProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const { active } = useFamilies();
  const familyId = active?.familyId;
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<Problem>();
  // la pregunta en curso; al empezar otra conversación su respuesta se ignora
  const pending = useRef<number>(undefined);
  const count = useRef(0);

  const restart = useCallback(() => {
    pending.current = undefined;
    setMessages([]);
    setDraft("");
    setSending(false);
    setProblem(undefined);
  }, []);

  // otra familia empieza de cero
  // biome-ignore lint/correctness/useExhaustiveDependencies: solo al cambiar de familia
  useEffect(restart, [familyId]);

  async function send(question: string) {
    if (!familyId || pending.current !== undefined) return;
    count.current += 1;
    const id = count.current;
    pending.current = id;
    const history = recentTurns(
      messages.map((one) => ({ question: one.question, answer: one.answer?.text })),
    );
    setMessages((now) => [...now, { id, question }]);
    setDraft("");
    setSending(true);
    setProblem(undefined);
    try {
      const reply = (await session.request(`/api/families/${familyId}/assistant/questions`, {
        method: "POST",
        body: { question, today: today(), ...(history.length > 0 && { history }) },
      })) as { answer: string; facts: Fact[] };
      if (pending.current !== id) return;
      const answer = { text: reply.answer, facts: reply.facts };
      setMessages((now) => now.map((one) => (one.id === id ? { ...one, answer } : one)));
    } catch (failure) {
      if (pending.current !== id) return;
      // la pregunta vuelve al campo y no queda en la conversación
      setMessages((now) => now.filter((one) => one.id !== id));
      setDraft((now) => now || question);
      setProblem(
        errorCode(failure).endsWith(".USAGE_LIMIT_EXCEEDED")
          ? { quota: true }
          : { message: problemText(failure), retry: question },
      );
    }
    pending.current = undefined;
    setSending(false);
  }

  return (
    <ConversationContext
      value={{
        messages,
        draft,
        setDraft,
        sending,
        problem,
        ask: (text) => void send(text),
        restart,
      }}
    >
      {children}
    </ConversationContext>
  );
}

export function useConversation() {
  const conversation = useContext(ConversationContext);
  if (!conversation) throw new Error("Falta ConversationProvider");
  return conversation;
}
