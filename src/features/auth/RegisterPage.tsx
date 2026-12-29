import { texts } from "../../shared/i18n/es";
import { AuthForm } from "./AuthForm";
import { LOGIN_PATH } from "./paths";
import { useSession } from "./SessionContext";
import { registerRules } from "./validation";

export function RegisterPage() {
  const { session } = useSession();

  return (
    <AuthForm
      title={texts.auth.registerTitle}
      submitLabel={texts.auth.registerSubmit}
      busyLabel={texts.auth.registerBusy}
      rules={registerRules}
      newPassword
      other={{ ...texts.auth.toLogin, to: LOGIN_PATH }}
      onSubmit={({ displayName, email, password }, remember, onSlow) =>
        session.register({ displayName, email, password, remember }, onSlow)
      }
    />
  );
}
