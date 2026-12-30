// src/app/sections.tsx
import { AiPage } from "../features/ai/AiPage";
import { BudgetsPage } from "../features/budgets/BudgetsPage";
import { CategoriesPage } from "../features/categories/CategoriesPage";
import { CATEGORIES_PATH } from "../features/categories/paths";
import { FamilyPage } from "../features/family/FamilyPage";
import { FAMILY_PATH } from "../features/family/paths";
import { HomePage } from "../features/home/HomePage";
import { MovementsPage } from "../features/movements/MovementsPage";
import { PaymentMethodsPage } from "../features/payment-methods/PaymentMethodsPage";
import { ReportsPage } from "../features/reports/ReportsPage";
import { texts } from "../shared/i18n/es";

// El orden es el del menú (RF-02).
export const sections = [
  { path: "/", icon: "home", label: texts.sections.home, Page: HomePage },
  {
    path: "/movimientos",
    // el movimiento abierto forma parte de la misma página
    route: "/movimientos/:itemId?",
    icon: "movements",
    label: texts.sections.movements,
    Page: MovementsPage,
  },
  { path: "/reportes", icon: "reports", label: texts.sections.reports, Page: ReportsPage },
  { path: "/presupuestos", icon: "budgets", label: texts.sections.budgets, Page: BudgetsPage },
  { path: "/ia", icon: "ai", label: texts.sections.ai, Page: AiPage },
  {
    path: CATEGORIES_PATH,
    // la categoría abierta forma parte de la misma página
    route: `${CATEGORIES_PATH}/:categoryId?`,
    icon: "categories",
    label: texts.sections.categories,
    Page: CategoriesPage,
  },
  {
    path: "/medios-de-pago",
    icon: "paymentMethods",
    label: texts.sections.paymentMethods,
    Page: PaymentMethodsPage,
  },
  { path: FAMILY_PATH, icon: "person", label: texts.family.mine, Page: FamilyPage },
] as const;
