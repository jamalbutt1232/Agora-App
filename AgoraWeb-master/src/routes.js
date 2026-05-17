import Index from "views/Index.js";
import Suggestions from "views/Suggestions.js";
import Login from "views/examples/Login.js";
import Character from "views/Character.js";
import Question from "views/Question.js";
import QuestionStat from "views/QuestionStat";
import Reports from "views/Reports";
import Trend from "views/Trend";
import Survey from "views/Survey";
import SurveyStat from "views/SurveyStat";

var routes = [
  {
    path: "/index",
    name: "Pannello di controllo",
    icon: "ni ni-tv-2 text-default",
    component: Index,
    layout: "/admin",
  },
  {
    path: "/Trend",
    name: "Trend",
    icon: "ni ni-chart-bar-32 text-default",
    component: Trend,
    layout: "/admin",
  },
  {
    path: "/questionStat",
    name: "Statistiche delle consultazioni",
    icon: "ni ni-chart-pie-35 text-default",
    component: QuestionStat,
    layout: "/admin",
  },
  {
    path: "/SurveyStat",
    name: "Statistiche del sondaggio",
    icon: "ni ni-folder-17 text-default",
    component: SurveyStat,
    layout: "/admin",
  },
  {
    path: "/addCharacter",
    name: "Inserisci una politico",
    icon: "ni ni-single-02 text-default",
    component: Character,
    layout: "/admin",
  },
  {
    path: "/addQuestion",
    name: "Richiedi una consultazione",
    icon: "ni ni-archive-2 text-default",
    component: Question,
    layout: "/admin",
  },
  {
    path: "/addSurvey",
    name: "Richiedi un sondaggio",
    icon: "ni ni-box-2 text-default",
    component: Survey,
    layout: "/admin",
  },
  {
    path: "/suggestions",
    name: "Inserimenti proposti",
    icon: "ni ni-bulb-61 text-default",
    component: Suggestions,
    layout: "/admin",
  },
  {
    path: "/reports",
    name: "Rapporto utenti",
    icon: "ni ni-notification-70 text-default",
    component: Reports,
    layout: "/admin",
  },
  {
    path: "/login",
    name: "Logout",
    icon: "ni ni-button-power text-danger",
    component: Login,
    layout: "/auth",
  },
];
export default routes;
