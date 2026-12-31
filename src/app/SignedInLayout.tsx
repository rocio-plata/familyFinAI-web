import { AccountProvider } from "../features/account/AccountContext";
import { FamiliesProvider, useFamilies } from "../features/account/FamiliesContext";
import { ConversationProvider } from "../features/assistant/Conversation";
import { useSession } from "../features/auth/SessionContext";
import { BackProvider } from "../shared/ui/back";
import { SubtitleContext } from "../shared/ui/SubtitleContext";
import { Layout } from "./Layout";

/** La disposición con los datos de la persona, que se descartan al salir o cambiar de cuenta. */
export function SignedInLayout() {
  const { state } = useSession();
  if (state.status !== "signedIn") return null;

  return (
    <FamiliesProvider key={state.userId} userId={state.userId}>
      <AccountProvider>
        <Subtitle>
          <BackProvider>
            <ConversationProvider>
              <Layout />
            </ConversationProvider>
          </BackProvider>
        </Subtitle>
      </AccountProvider>
    </FamiliesProvider>
  );
}

function Subtitle({ children }: { children: React.ReactNode }) {
  const { active } = useFamilies();
  return <SubtitleContext value={active?.name}>{children}</SubtitleContext>;
}
