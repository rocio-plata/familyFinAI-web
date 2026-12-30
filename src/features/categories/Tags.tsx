import { type FormEvent, useRef, useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { TextField } from "../../shared/ui/TextField";
import { useSession } from "../auth/SessionContext";
import styles from "./categories.module.css";
import { isRejection, type Rejection } from "./errors";
import { type Category, inDisplayOrder, type Tag } from "./rules";
import { SortableList } from "./SortableList";

const t = texts.categories;
const MAX_NAME = 30;

export type TagEditor = {
  familyId: string;
  /** Hay un cambio en curso en la página. */
  busy: boolean;
  setBusy: (busy: boolean) => void;
  /** Aplica el cambio a las etiquetas y vuelve a pedir los datos. */
  onChange: (change: (tags: Tag[]) => Tag[]) => void;
  /** Muestra ya el nuevo orden, antes de guardarlo. */
  onReorder: (ids: string[]) => void;
  /** La lista ya no vale: se vuelve a pedir. */
  onStale: () => void;
  onRejected: (reason: Rejection) => void;
};

type Open = { tag: Tag; action: "rename" | "remove" };

/** Etiquetas de una categoría. Sin `editor` solo se ven. */
export function Tags({ category, editor }: { category: Category; editor?: TagEditor }) {
  const { session } = useSession();
  const [draft, setDraft] = useState("");
  const [fieldError, setFieldError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [open, setOpen] = useState<Open>();
  const [sorting, setSorting] = useState(false);
  const busy = editor?.busy ?? false;
  const setBusy = (value: boolean) => editor?.setBusy(value);
  const heading = useRef<HTMLHeadingElement>(null);
  const addForm = useRef<HTMLFormElement>(null);

  // primero las activas y después las archivadas, cada grupo en su orden
  const tags = inDisplayOrder(category.tags).sort(
    (a, b) => Number(a.status === "DEPRECATED") - Number(b.status === "DEPRECATED"),
  );
  const path = editor && `/api/families/${editor.familyId}/categories/${category.id}/tags`;

  const patch = (id: string, changes: Partial<Tag>) =>
    editor?.onChange((list) => list.map((tag) => (tag.id === id ? { ...tag, ...changes } : tag)));

  /** Rechazos comunes: lo que se intentaba ya no tiene sentido. */
  function rejected(failure: unknown) {
    const rejection = isRejection(failure);
    const code = errorCode(failure);
    if (rejection) editor?.onRejected(rejection);
    else if (code.endsWith(".TAG_NOT_FOUND")) {
      setNotice(t.tagGone);
      editor?.onStale();
    } else if (code.endsWith(".CATEGORY_NOT_ACTIVE")) {
      setNotice(t.categoryArchived);
      editor?.onStale();
    } else return false;
    setOpen(undefined);
    return true;
  }

  async function run(change: () => Promise<void>) {
    setBusy(true);
    setNotice(undefined);
    try {
      await change();
    } catch (failure) {
      if (!rejected(failure)) setNotice(problemText(failure));
    }
    setBusy(false);
  }

  async function add(event: FormEvent) {
    event.preventDefault();
    const name = draft.trim();
    if (!path || busy) return;
    if (!name) return setFieldError(t.nameRequired);
    setBusy(true);
    setNotice(undefined);
    try {
      const created = (await session.request(path, { method: "POST", body: { name } })) as Tag;
      editor?.onChange((list) => [...list, created]);
      setDraft("");
      addForm.current?.querySelector("input")?.focus();
    } catch (failure) {
      if (errorCode(failure).endsWith(".DUPLICATE_TAG_NAME")) setFieldError(t.duplicateTag);
      else if (!rejected(failure)) setNotice(problemText(failure));
    }
    setBusy(false);
  }

  // el botón pulsado desaparece: el foco va al título en vez de perderse
  const archive = (tag: Tag) =>
    run(async () => {
      await session.request(`${path}/${tag.id}/deprecate`, { method: "POST" });
      patch(tag.id, { status: "DEPRECATED" });
      heading.current?.focus();
    });

  // como con las categorías: el backend conserva la posición y después se lleva al final
  const reactivate = (tag: Tag) =>
    run(async () => {
      await session.request(`${path}/${tag.id}/reactivate`, { method: "POST" });
      let last = Math.max(0, ...category.tags.map(({ displayOrder }) => displayOrder)) + 1;
      try {
        const body = { orderedTagIds: [...active.map(({ id }) => id), tag.id] };
        await session.request(`${path}/order`, { method: "PUT", body });
      } catch {
        last = tag.displayOrder;
        setNotice(t.tagReactivatedNotMoved);
      }
      patch(tag.id, { status: "ACTIVE", displayOrder: last });
      heading.current?.focus();
    });

  const active = tags.filter(({ status }) => status === "ACTIVE");
  const isSorting = !!editor && sorting && active.length > 1;

  async function reorder(ids: string[]) {
    const previous = active.map(({ id }) => id);
    setBusy(true);
    setNotice(undefined);
    editor?.onReorder(ids);
    try {
      await session.request(`${path}/order`, { method: "PUT", body: { orderedTagIds: ids } });
      editor?.onStale();
    } catch (failure) {
      editor?.onReorder(previous);
      if (errorCode(failure).endsWith(".INVALID_TAG_ORDER")) {
        setNotice(t.orderChanged);
        editor?.onStale();
      } else if (!rejected(failure)) setNotice(problemText(failure));
    }
    setBusy(false);
  }

  const button = (label: string, name: string, onClick: () => void) => (
    <button
      type="button"
      className={styles.tagAction}
      aria-label={name}
      disabled={busy}
      onClick={(event) => {
        // Safari no enfoca al pulsar, y el diálogo devuelve el foco a quien lo tenía
        event.currentTarget.focus();
        onClick();
      }}
    >
      {label}
    </button>
  );

  return (
    <>
      <h3 ref={heading} tabIndex={-1}>
        {t.tags}
      </h3>
      {notice && <p role="status">{notice}</p>}
      {editor && active.length > 1 && (
        <div className={styles.toolbar}>
          <button type="button" className={styles.action} onClick={() => setSorting(!isSorting)}>
            {isSorting ? t.finishReorder : t.reorderTags}
          </button>
        </div>
      )}
      {isSorting ? (
        <SortableList
          label={t.reorderTagsLabel}
          busy={busy}
          items={active}
          onReorder={(ids) => void reorder(ids)}
        />
      ) : tags.length === 0 ? (
        <p>{t.noTags}</p>
      ) : (
        <ul className={styles.tags} aria-label={t.tags}>
          {tags.map((tag) => (
            <li key={tag.id} className={tag.status === "DEPRECATED" ? styles.muted : undefined}>
              <span>{tag.name}</span>
              {tag.status === "DEPRECATED" && <small>{t.tagArchived}</small>}
              {editor && (
                <div className={styles.actions}>
                  {tag.status === "ACTIVE" ? (
                    <>
                      {button(t.rename, t.renameTag(tag.name), () =>
                        setOpen({ tag, action: "rename" }),
                      )}
                      {button(t.archive, t.archiveTag(tag.name), () => void archive(tag))}
                    </>
                  ) : (
                    button(t.reactivate, t.reactivateTag(tag.name), () => void reactivate(tag))
                  )}
                  {button(t.remove, t.removeTag(tag.name), () =>
                    setOpen({ tag, action: "remove" }),
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {editor && !isSorting && (
        <form ref={addForm} className={styles.addTag} noValidate onSubmit={add}>
          <TextField
            label={t.addTag}
            value={draft}
            maxLength={MAX_NAME}
            autoComplete="off"
            error={fieldError}
            onChange={(event) => {
              setDraft(event.target.value);
              setFieldError(undefined);
            }}
          />
          <button type="submit" className={styles.action} disabled={busy}>
            {t.addTagButton}
          </button>
        </form>
      )}
      {editor && open?.action === "rename" && (
        <RenameDialog
          path={`${path}/${open.tag.id}`}
          tag={open.tag}
          onClose={() => setOpen(undefined)}
          onDone={(name) => {
            patch(open.tag.id, { name });
            setOpen(undefined);
          }}
          rejected={rejected}
        />
      )}
      {editor && open?.action === "remove" && (
        <RemoveDialog
          path={`${path}/${open.tag.id}`}
          tag={open.tag}
          onClose={() => setOpen(undefined)}
          onDone={(change) => {
            editor.onChange(change);
            setOpen(undefined);
            heading.current?.focus();
          }}
          rejected={rejected}
        />
      )}
    </>
  );
}

type DialogProps = {
  path: string;
  tag: Tag;
  onClose: () => void;
  rejected: (failure: unknown) => boolean;
};

function RenameDialog(props: DialogProps & { onDone: (name: string) => void }) {
  const { path, tag, onClose, onDone, rejected } = props;
  const { session } = useSession();
  const [name, setName] = useState(tag.name);
  const [fieldError, setFieldError] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function save() {
    const trimmed = name.trim();
    if (!trimmed) return setFieldError(t.nameRequired);
    if (trimmed === tag.name) return onClose();
    setBusy(true);
    setError(undefined);
    try {
      await session.request(path, { method: "PATCH", body: { name: trimmed } });
      onDone(trimmed);
    } catch (failure) {
      setBusy(false);
      if (errorCode(failure).endsWith(".DUPLICATE_TAG_NAME")) setFieldError(t.duplicateTag);
      else if (!rejected(failure)) setError(problemText(failure));
    }
  }

  return (
    <FormDialog
      title={t.renameTagTitle}
      dirty={name !== tag.name}
      busy={busy}
      error={error}
      onSubmit={save}
      onClose={onClose}
    >
      <TextField
        label={t.tagName}
        value={name}
        maxLength={MAX_NAME}
        autoComplete="off"
        error={fieldError}
        onChange={(event) => {
          setName(event.target.value);
          setFieldError(undefined);
        }}
      />
    </FormDialog>
  );
}

/** Confirma quitar. Si tiene movimientos, ofrece archivarla. */
function RemoveDialog(props: DialogProps & { onDone: (change: (tags: Tag[]) => Tag[]) => void }) {
  const { path, tag, onClose, onDone, rejected } = props;
  const { session } = useSession();
  const [inUse, setInUse] = useState(false);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const active = tag.status === "ACTIVE";

  async function confirm() {
    setBusy(true);
    setError(undefined);
    try {
      if (inUse) {
        await session.request(`${path}/deprecate`, { method: "POST" });
        onDone((list) =>
          list.map((item) => (item.id === tag.id ? { ...item, status: "DEPRECATED" } : item)),
        );
      } else {
        await session.request(path, { method: "DELETE" });
        onDone((list) => list.filter(({ id }) => id !== tag.id));
      }
    } catch (failure) {
      setBusy(false);
      if (errorCode(failure).endsWith(".TAG_HAS_ASSOCIATED_ITEMS")) setInUse(true);
      else if (!rejected(failure)) setError(problemText(failure));
    }
  }

  const offer = active ? t.tagInUseOfferArchive : t.tagInUseArchived;

  return (
    <FormDialog
      title={inUse ? t.tagInUseTitle : t.removeTagTitle}
      dirty={false}
      busy={busy}
      error={error}
      submitLabel={inUse ? (active ? t.archive : null) : t.remove}
      cancelLabel={inUse && !active ? t.understood : undefined}
      onSubmit={confirm}
      onClose={onClose}
    >
      <p>{inUse ? offer : t.removeTagMessage}</p>
    </FormDialog>
  );
}
