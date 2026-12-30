import { useContext, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { SubtitleContext } from "../../shared/ui/SubtitleContext";
import { useFamilies } from "../account/FamiliesContext";
import { useResource } from "../account/useResource";
import { useSession } from "../auth/SessionContext";
import { CategoryActionDialog } from "./CategoryActionDialog";
import { archivedLabel, CategoryDetail } from "./CategoryDetail";
import { CategoryFormDialog } from "./CategoryFormDialog";
import { CategoryIcon } from "./CategoryIcon";
import styles from "./categories.module.css";
import { isRejection, type Rejection } from "./errors";
import { CATEGORIES_PATH } from "./paths";
import {
  type Category,
  type CategoryType,
  colorOf,
  inDisplayOrder,
  matches,
  withOrder,
} from "./rules";
import { SortableList } from "./SortableList";

const t = texts.categories;
const TYPES: CategoryType[] = ["EXPENSE", "INCOME"];
const TYPE_PARAM = "tipo";

export function CategoriesPage() {
  const { active } = useFamilies();
  const subtitle = useContext(SubtitleContext);

  return (
    <>
      <h1>{texts.sections.categories}</h1>
      {subtitle && <p>{subtitle}</p>}
      {/* al cambiar de familia no se conservan los datos ni la búsqueda */}
      {active && (
        <Categories
          key={active.familyId}
          familyId={active.familyId}
          isOwner={active.role === "OWNER"}
        />
      )}
    </>
  );
}

function Categories({ familyId, isOwner }: { familyId: string; isOwner: boolean }) {
  const { reload: reloadFamilies } = useFamilies();
  const { data, failed, reload, update } = useResource<Category[]>(
    `/api/families/${familyId}/categories?includeDeprecated=true`,
  );
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<"create" | "edit">();
  const [notice, setNotice] = useState<string>();
  const [action, setAction] = useState<"archive" | "delete">();
  // una sola operación de cambio a la vez, venga de donde venga
  const [busy, setBusy] = useState(false);
  const [removed, setRemoved] = useState<string>();
  const [sorting, setSorting] = useState<CategoryType>();
  const { session } = useSession();
  const { categoryId } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const all = data ? inDisplayOrder(data) : undefined;
  const selected = all?.find(({ id }) => id === categoryId);
  const type: CategoryType =
    selected?.type ?? (params.get(TYPE_PARAM) === "ingresos" ? "INCOME" : "EXPENSE");
  const missing = !!all && !!categoryId && categoryId !== removed && !selected;

  // una dirección de otra familia, o de una categoría que ya no existe, vuelve a la lista
  useEffect(() => {
    if (missing) void navigate(CATEGORIES_PATH, { replace: true, state: { gone: true } });
  }, [missing, navigate]);

  const openForm = (next: "create" | "edit") => {
    setNotice(undefined);
    setForm(next);
  };

  const saved = (category: Category) => {
    setForm(undefined);
    // se aplica ya, para que la nueva exista al abrir su dirección, y después se confirma
    update((list) =>
      list.some(({ id }) => id === category.id)
        ? list.map((item) => (item.id === category.id ? category : item))
        : [...list, category],
    );
    reload();
    const query = category.type === "INCOME" ? `?${TYPE_PARAM}=ingresos` : "";
    if (category.id !== categoryId) void navigate(`${CATEGORIES_PATH}/${category.id}${query}`);
  };

  const rejected = (reason: Rejection) => {
    setForm(undefined);
    setAction(undefined);
    setNotice(reason === "role" ? t.notAllowed : t.gone);
    // si ya no existe, al recargar la lista su dirección deja de valer
    if (reason === "role") reloadFamilies();
    reload();
  };

  const search = type === "INCOME" ? `?${TYPE_PARAM}=ingresos` : "";
  const change = (id: string, changes: Partial<Category>) =>
    update((list) => list.map((item) => (item.id === id ? { ...item, ...changes } : item)));

  function done(category: Category, what: "archive" | "delete") {
    setAction(undefined);
    if (what === "archive") {
      change(category.id, { status: "DEPRECATED", deprecatedAt: new Date().toISOString() });
    } else {
      // la borrada a propósito no es una que «ya no está disponible»
      setRemoved(category.id);
      void navigate(`${CATEGORIES_PATH}${search}`, { replace: true });
      update((list) => list.filter(({ id }) => id !== category.id));
    }
    reload();
  }

  // el backend conserva la posición que tenía: una segunda llamada la lleva al final
  async function reactivate(category: Category, activeIds: string[]) {
    setBusy(true);
    setNotice(undefined);
    const base = `/api/families/${familyId}/categories`;
    try {
      await session.request(`${base}/${category.id}/reactivate`, { method: "POST" });
      try {
        const orderedCategoryIds = [...activeIds, category.id];
        await session.request(`${base}/order`, { method: "PUT", body: { orderedCategoryIds } });
      } catch {
        setNotice(t.reactivatedNotMoved);
      }
      change(category.id, { status: "ACTIVE", deprecatedAt: null });
      reload();
    } catch (failure) {
      const rejection = isRejection(failure);
      if (rejection) rejected(rejection);
      else setNotice(problemText(failure));
    }
    setBusy(false);
  }

  // se ve ya en pantalla y se deshace si el backend no lo guarda
  async function reorder(previous: Category[], ids: string[]) {
    const previousIds = previous.map(({ id }) => id);
    const apply = (order: string[]) =>
      update((list) => [
        ...withOrder(
          list.filter((c) => c.type === type),
          order,
        ),
        ...list.filter((c) => c.type !== type),
      ]);
    setBusy(true);
    setNotice(undefined);
    apply(ids);
    try {
      const path = `/api/families/${familyId}/categories/order`;
      await session.request(path, { method: "PUT", body: { orderedCategoryIds: ids } });
      reload();
    } catch (failure) {
      apply(previousIds);
      const rejection = isRejection(failure);
      if (rejection) {
        setSorting(undefined);
        rejected(rejection);
      } else if (errorCode(failure).endsWith(".INVALID_CATEGORY_ORDER")) {
        setNotice(t.orderChanged);
        reload();
      } else setNotice(problemText(failure));
    }
    setBusy(false);
  }

  if (!all) {
    return failed ? (
      <div role="alert">
        <p>{t.loadError}</p>
        <button type="button" className={styles.action} onClick={reload}>
          {texts.auth.retry}
        </button>
      </div>
    ) : (
      <p role="status">{t.loading}</p>
    );
  }

  const ofType = all.filter((category) => category.type === type);
  const visible = ofType.filter((category) => matches(category, query));
  const activeOnes = visible.filter(({ status }) => status === "ACTIVE");
  const archived = visible.filter(({ status }) => status === "DEPRECATED");
  const canReorder = isOwner && !query && activeOnes.length > 1;
  // cambiar de tipo, perder el rol o quedarse con una sale del modo
  const isSorting = sorting === type && canReorder;

  const rows = (categories: Category[], label: string) => (
    <ul className={styles.list} aria-label={label}>
      {categories.map((category) => (
        <li key={category.id}>
          <Link
            to={`${CATEGORIES_PATH}/${category.id}${search}`}
            className={styles.row}
            aria-current={category.id === categoryId ? "page" : undefined}
          >
            <CategoryIcon icon={category.icon} color={colorOf(category, all)} />
            <span className={styles.rowText}>
              <strong>{category.name}</strong>
              <span>
                {category.status === "DEPRECATED"
                  ? archivedLabel(category)
                  : inDisplayOrder(category.tags)
                      .filter(({ status }) => status === "ACTIVE")
                      .map(({ name }) => name)
                      .join(" · ")}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className={selected ? `${styles.page} ${styles.withDetail}` : styles.page}>
      <div className={styles.master}>
        {(notice || location.state?.gone) && <p role="status">{notice ?? t.gone}</p>}
        {isOwner && !isSorting && (
          <div className={styles.toolbar}>
            <button
              type="button"
              className={styles.action}
              onClick={(event) => {
                event.currentTarget.focus();
                openForm("create");
              }}
            >
              {t.create}
            </button>
          </div>
        )}
        <div className={styles.types}>
          {TYPES.map((value) => (
            <button
              key={value}
              type="button"
              className={styles.type}
              aria-pressed={value === type}
              onClick={() => {
                setSorting(undefined);
                // sustituye en el historial: cambiar de pestaña no es navegar
                if (categoryId) {
                  void navigate(
                    {
                      pathname: CATEGORIES_PATH,
                      search: value === "INCOME" ? "?tipo=ingresos" : "",
                    },
                    { replace: true },
                  );
                } else setParams(value === "INCOME" ? { tipo: "ingresos" } : {}, { replace: true });
              }}
            >
              {t.types[value]} (
              {all.filter((c) => c.type === value && c.status === "ACTIVE").length})
            </button>
          ))}
        </div>
        {isSorting ? (
          <>
            <div className={styles.toolbar}>
              <button type="button" className={styles.action} onClick={() => setSorting(undefined)}>
                {t.finishReorder}
              </button>
            </div>
            <SortableList
              label={t.reorderLabel}
              busy={busy}
              items={activeOnes.map((category) => ({
                id: category.id,
                name: category.name,
                icon: <CategoryIcon icon={category.icon} color={colorOf(category, all)} />,
              }))}
              onReorder={(ids) => void reorder(activeOnes, ids)}
            />
          </>
        ) : (
          <>
            <input
              type="search"
              className={styles.search}
              aria-label={t.search}
              placeholder={t.search}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {ofType.length === 0 && (
              <p>
                {t.empty[type]} {isOwner && t.createHint}
              </p>
            )}
            {ofType.length > 0 && visible.length === 0 && <p>{t.noResults}</p>}
            {activeOnes.length > 0 && rows(activeOnes, t.listLabel)}
            {canReorder && (
              <div className={styles.toolbar}>
                <button type="button" className={styles.action} onClick={() => setSorting(type)}>
                  {t.reorder}
                </button>
              </div>
            )}
            {archived.length > 0 && (
              <details className={styles.archived}>
                <summary>
                  {t.archivedTitle} ({archived.length})
                </summary>
                {rows(archived, t.archivedTitle)}
              </details>
            )}
          </>
        )}
      </div>
      {selected && (
        <CategoryDetail
          category={selected}
          color={colorOf(selected, all)}
          back={`${CATEGORIES_PATH}${search}`}
          onEdit={isOwner && selected.status === "ACTIVE" ? () => openForm("edit") : undefined}
          onArchive={
            isOwner && selected.status === "ACTIVE" ? () => setAction("archive") : undefined
          }
          onReactivate={
            isOwner && selected.status === "DEPRECATED"
              ? () =>
                  void reactivate(
                    selected,
                    all
                      .filter((c) => c.type === selected.type && c.status === "ACTIVE")
                      .map(({ id }) => id),
                  )
              : undefined
          }
          onDelete={isOwner ? () => setAction("delete") : undefined}
          busy={busy}
          // lo escrito para una etiqueta no pasa a otra categoría
          key={selected.id}
          tagEditor={
            isOwner && selected.status === "ACTIVE"
              ? {
                  familyId,
                  busy,
                  setBusy,
                  onChange: (apply) => {
                    change(selected.id, { tags: apply(selected.tags) });
                    reload();
                  },
                  onReorder: (ids) => change(selected.id, { tags: withOrder(selected.tags, ids) }),
                  onStale: reload,
                  onRejected: rejected,
                }
              : undefined
          }
        />
      )}
      {isOwner && action && selected && (
        <CategoryActionDialog
          familyId={familyId}
          category={selected}
          action={action}
          onClose={() => setAction(undefined)}
          onDone={(what) => done(selected, what)}
          onRejected={rejected}
        />
      )}
      {isOwner && (form === "create" || (form === "edit" && selected)) && (
        <CategoryFormDialog
          familyId={familyId}
          category={form === "edit" ? selected : undefined}
          initialType={type}
          onClose={() => setForm(undefined)}
          onSaved={saved}
          onRejected={rejected}
        />
      )}
    </div>
  );
}
