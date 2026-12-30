import { useState } from "react";
import { texts } from "../../shared/i18n/es";
import { LogoutFlow } from "../auth/LogoutFlow";
import { useAccount } from "./AccountContext";
import styles from "./account.module.css";
import { ChangePasswordDialog } from "./ChangePasswordDialog";
import { EditNameDialog } from "./EditNameDialog";

const t = texts.profile;
type Dialog = "name" | "password" | "logout" | "logoutAll";

export function ProfilePage() {
  const { profile, profileFailed, reloadProfile } = useAccount();
  const [dialog, setDialog] = useState<Dialog>();
  const [changed, setChanged] = useState(false);
  const close = () => setDialog(undefined);
  // Safari no enfoca los botones al pulsarlos, y el diálogo devuelve el foco a quien lo tenía
  const open = (button: HTMLButtonElement, next: Dialog) => {
    button.focus();
    setChanged(false);
    setDialog(next);
  };

  return (
    <>
      <h1>{texts.header.profileLink}</h1>
      {profile ? (
        <dl className={styles.data}>
          <dt>{texts.auth.displayName}</dt>
          <dd>{profile.displayName}</dd>
          <dt>{texts.auth.email}</dt>
          <dd>{profile.email}</dd>
        </dl>
      ) : profileFailed ? (
        <div role="alert" className={styles.notice}>
          <p>{t.loadError}</p>
          <button type="button" className={styles.action} onClick={reloadProfile}>
            {texts.auth.retry}
          </button>
        </div>
      ) : (
        <p role="status">{texts.header.loadingFamilies}</p>
      )}
      <p role="status">{changed && t.passwordChanged}</p>
      <div className={styles.actions}>
        {profile && (
          <button
            type="button"
            className={styles.action}
            onClick={(event) => open(event.currentTarget, "name")}
          >
            {t.editName}
          </button>
        )}
        <button
          type="button"
          className={styles.action}
          onClick={(event) => open(event.currentTarget, "password")}
        >
          {t.changePassword}
        </button>
        <button
          type="button"
          className={styles.action}
          onClick={(event) => open(event.currentTarget, "logout")}
        >
          {texts.auth.logout}
        </button>
        <button
          type="button"
          className={styles.action}
          onClick={(event) => open(event.currentTarget, "logoutAll")}
        >
          {t.logoutAll}
        </button>
      </div>
      {dialog === "name" && profile && (
        <EditNameDialog current={profile.displayName} onClose={close} />
      )}
      {dialog === "password" && (
        <ChangePasswordDialog
          onClose={close}
          onChanged={() => {
            close();
            setChanged(true);
          }}
        />
      )}
      {dialog === "logout" && <LogoutFlow onCancel={close} />}
      {dialog === "logoutAll" && <LogoutFlow everywhere onCancel={close} />}
    </>
  );
}
