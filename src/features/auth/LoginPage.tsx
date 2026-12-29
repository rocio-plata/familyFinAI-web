import { texts } from "../../shared/i18n/es";
import { AuthForm } from "./AuthForm";
import { REGISTER_PATH } from "./paths";
import { useSession } from "./SessionContext";
import { loginRules } from "./validation";

export function LoginPage() {
  const { session, state } = useSession();
  const reason = state.status === "signedOut" ? state.reason : undefined;

  return (
    <AuthForm
      title={texts.auth.loginTitle}
      submitLabel={texts.auth.loginSubmit}
      busyLabel={texts.auth.loginBusy}
      rules={loginRules}
      notice={reason && texts.auth.ended[reason]}
      other={{ ...texts.auth.toRegister, to: REGISTER_PATH }}
      onSubmit={({ email, password }, remember, onSlow) =>
        session.login({ email, password, remember }, onSlow)
      }
    />
  );
}
