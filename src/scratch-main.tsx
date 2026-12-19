import { createRoot } from "react-dom/client";
import { useState } from "react";
import "./index.css";
import { Guided, SERIF } from "./components/challenge-tools/ToolUI";
function G() {
  const [a, setA] = useState(["בחור חרדי", "", "", ""]);
  const before = (<div className="space-y-3"><p>לפני שעונים, כדאי לעצור לרגע ולהיזכר במטופל אחד שהיה לך ממש טוב לעבוד איתו. מישהו שחיכית לפגישות איתו.</p><p className="text-lg font-semibold text-primary sm:text-xl" style={{ fontFamily: SERIF }}>זה המטופל שהיית רוצה שיגיעו אליך עוד רבים כמוהו.</p><p className="text-base text-foreground/75">אפשר לחבר כמה אנשים שפגשת לדמות אחת. בלי שם ובלי פרטים מזהים.</p></div>);
  return <Guided eyebrow="e" title="t" intro={<p>i</p>} conversational questions={[{before, label:"מי הוא, ומה קרה בחייו ברגע שפנה אליך?",hint:"באיזה שלב בחיים הוא היה",example:"למשל: אמא בת 34"},{label:"q2",hint:"h"},{label:"q3",hint:"h"},{label:"q4",hint:"h"}]} reactions={["r","r","r"]} answers={a} setAnswers={setA} canStart gate={null} writingText="w" finishLabel="f" onFinish={()=>true} showSamples={false} />;
}
createRoot(document.getElementById("root")!).render(<div dir="rtl" className="min-h-screen bg-mentor-bg font-body text-foreground"><div className="mx-auto max-w-5xl px-4"><G/></div></div>);
