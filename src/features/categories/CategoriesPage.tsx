import { useContext, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { texts } from "../../shared/i18n/es";
import { SubtitleContext } from "../../shared/ui/SubtitleContext";
import { useFamilies } from "../account/FamiliesContext";
import { useResource } from "../account/useResource";
import { archivedLabel, CategoryDetail } from "./CategoryDetail";
import { CategoryIcon } from "./CategoryIcon";
import styles from "./categories.module.css";
import { CATEGORIES_PATH } from "./paths";
import { type Category, type CategoryType, colorOf, inDisplayOrder, matches } from "./rules";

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
      {active && <Categories key={active.familyId} familyId={active.familyId} />}
    </>
  );
}

function Categories({ familyId }: { familyId: string }) {
  const { data, failed, reload } = useResource<Category[]>(
    `/api/families/${familyId}/categories?includeDeprecated=true`,
  );
  const [query, setQuery] = useState("");
  const { categoryId } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const all = data ? inDisplayOrder(data) : undefined;
  const selected = all?.find(({ id }) => id === categoryId);
  const type: CategoryType =
    selected?.type ?? (params.get(TYPE_PARAM) === "ingresos" ? "INCOME" : "EXPENSE");
  const missing = !!all && !!categoryId && !selected;

  // una dirección de otra familia, o de una categoría que ya no existe, vuelve a la lista
  useEffect(() => {
    if (missing) void navigate(CATEGORIES_PATH, { replace: true, state: { gone: true } });
  }, [missing, navigate]);

  if (!all) {
    return failed ? (
      <div role="alert">
        <p>{t.loadError}</p>
        <button type="button" className={styles.action} onClick={reload}>
          {texts.auth.retry}
        </button>
      </div>
    ) : (
      <p role="status">{texts.header.loadingFamilies}</p>
    );
  }

  const search = type === "INCOME" ? `?${TYPE_PARAM}=ingresos` : "";
  const ofType = all.filter((category) => category.type === type);
  const visible = ofType.filter((category) => matches(category, query));
  const activeOnes = visible.filter(({ status }) => status === "ACTIVE");
  const archived = visible.filter(({ status }) => status === "DEPRECATED");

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
        {location.state?.gone && <p role="status">{t.gone}</p>}
        <div className={styles.types}>
          {TYPES.map((value) => (
            <button
              key={value}
              type="button"
              className={styles.type}
              aria-pressed={value === type}
              onClick={() => {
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
        <input
          type="search"
          className={styles.search}
          aria-label={t.search}
          placeholder={t.search}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {ofType.length === 0 && <p>{t.empty[type]}</p>}
        {ofType.length > 0 && visible.length === 0 && <p>{t.noResults}</p>}
        {activeOnes.length > 0 && rows(activeOnes, t.listLabel)}
        {archived.length > 0 && (
          <details className={styles.archived}>
            <summary>
              {t.archivedTitle} ({archived.length})
            </summary>
            {rows(archived, t.archivedTitle)}
          </details>
        )}
      </div>
      {selected && (
        <CategoryDetail
          category={selected}
          color={colorOf(selected, all)}
          back={`${CATEGORIES_PATH}${search}`}
        />
      )}
    </div>
  );
}
