import { FiMessageSquare } from "react-icons/fi";

import Feedback from "./Feedback";
import SystemAdminShell from "../components/SystemAdminShell";

export default function SystemAdminFeedback() {
  return (
    <SystemAdminShell subtitle="User Feedback">
        <div className="flex items-center gap-2 mb-6">
          <FiMessageSquare className="text-slate-400" />
          <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">
            Feedback from mobile app users
          </span>
        </div>
        <Feedback />
    </SystemAdminShell>
  );
}
