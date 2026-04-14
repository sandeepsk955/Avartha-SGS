// src/pages/AdminGuide.jsx
import React from "react";
import { useAuth } from "../../contexts/AuthContext";
import {
  BookOpen,
  ShieldCheck,
  Zap,
  Target,
  ListChecks,
  Layers,
  CheckSquare,
  GitPullRequest,
  Bug,
  FileText,
  ChevronRight,
  Info,
  Lock,
  Share2,
  Download,
} from "lucide-react";
import { Link } from "react-router-dom";

const Section = ({ icon: Icon, title, children, pill }) => (
  <div className="bg-white rounded-2xl border-2 border-slate-100 shadow-sm p-6">
    <div className="flex items-start gap-3 mb-4">
      <div className="p-2 rounded-xl bg-slate-900 text-white">
        <Icon className="h-5 w-5" />
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-bold text-slate-900">{title}</h3>
          {pill ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 uppercase tracking-wide">
              {pill}
            </span>
          ) : null}
        </div>
        <div className="mt-3 text-slate-700 leading-relaxed">{children}</div>
      </div>
    </div>
  </div>
);

const Badge = ({ children, tone = "slate" }) => {
  const tones = {
    slate: "bg-slate-100 text-slate-700 border-slate-200",
    red: "bg-rose-50 text-rose-700 border-rose-200",
    green: "bg-emerald-50 text-emerald-700 border-emerald-200",
    blue: "bg-blue-50 text-blue-700 border-blue-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
    violet: "bg-violet-50 text-violet-700 border-violet-200",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase border ${tones[tone]}`}
    >
      {children}
    </span>
  );
};

const Divider = () => <div className="h-px bg-slate-100 my-6" />;

const AdminGuide = () => {
  const { user } = useAuth();

  // role-gate: only admins see the full guide
  if (!user || user?.role !== "admin") {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="bg-white border-2 border-amber-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-amber-100 text-amber-700">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Admin Only</h2>
              <p className="text-slate-600 mt-1">
                This page is visible to admins. If you believe this is a mistake, please
                contact an admin to update your role.
              </p>
              <div className="mt-4 flex items-center gap-2">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1 px-3 py-2 text-sm font-bold rounded-lg bg-slate-900 text-white hover:bg-slate-800"
                >
                  Go to Dashboard <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-white via-red-50/30 to-orange-50/30 rounded-3xl shadow-lg border border-red-100/50 p-8">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-40 h-40 bg-gradient-to-br from-[#FF3C1F]/10 to-orange-500/10 rounded-full blur-3xl" />
        <div className="relative flex items-start justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-xl bg-[#FF3C1F] px-4 py-2 shadow-lg mb-3">
              <BookOpen className="h-4 w-4 text-white" />
              <span className="text-xs font-bold text-white uppercase tracking-wide">
                Admin Guide
              </span>
            </div>
            <h1 className="text-4xl font-black text-slate-900">How OptimaZira Works</h1>
            <p className="text-slate-600 mt-2">
              A simple, real-world flow—from projects to sprints, tasks, bugs, and
              reports.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/projects"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 text-white px-4 py-2 text-sm font-bold hover:bg-slate-800"
            >
              <Target className="h-4 w-4" />
              Go to Projects
            </Link>
            <Link
              to="/reports"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold border-2 border-slate-200 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Reports
            </Link>
          </div>
        </div>
      </div>

      {/* Overview chips */}
      <div className="flex flex-wrap gap-2">
        <Badge tone="violet">Projects</Badge>
        <Badge tone="blue">Backlog</Badge>
        <Badge tone="amber">Sprints</Badge>
        <Badge tone="slate">Tasks</Badge>
        <Badge tone="slate">Subtasks</Badge>
        <Badge tone="red">Bugs</Badge>
        <Badge tone="green">Reports</Badge>
      </div>

      {/* Sections */}
      <Section icon={ShieldCheck} title="1) Start a Project" pill="Foundation">
        <p>
          Create a <strong>Project</strong> (e.g., <em>“OptGrad Website”</em>). It’s the
          big container that will hold everything: sprints, tasks, bugs, and reports.
        </p>
      </Section>

      <Section icon={Layers} title="2) Capture Work in the Backlog" pill="Ideas → To-dos">
        <p className="mb-3">
          The <strong>Backlog</strong> is your project’s “to-do bucket.” Add tasks as you
          think of work. Nothing scheduled yet—just saved.
        </p>
        <ul className="list-disc pl-5 text-slate-700 space-y-1">
          <li>“Build Login Page”</li>
          <li>“Create Course List API”</li>
          <li>“Design Dashboard Cards”</li>
        </ul>
      </Section>

      <Section icon={Target} title="3) Plan a Sprint" pill="Short timebox">
        <p className="mb-3">
          Create a <strong>Sprint</strong> (usually 1–2 weeks, e.g., “Sprint 4:
          Nov&nbsp;10–24”) and move selected backlog tasks into it. Those moved tasks are
          the sprint’s commitment.
        </p>
      </Section>

      <Section icon={ListChecks} title="4) Do the Work (Simple Status Flow)" pill="Day-to-day">
        <div className="grid md:grid-cols-4 gap-3">
          {[
            { label: "To Do", tone: "slate" },
            { label: "In Progress", tone: "blue" },
            { label: "Ready for Testing", tone: "amber" },
            { label: "Done", tone: "green" },
          ].map((s) => (
            <div
              key={s.label}
              className="bg-slate-50 border-2 border-slate-100 rounded-xl p-3 flex items-center justify-between"
            >
              <span className="font-bold text-slate-800">{s.label}</span>
              <Badge tone={s.tone}>{s.label}</Badge>
            </div>
          ))}
        </div>
        <Divider />
        <p className="mb-2">
          Break bigger tasks into <strong>Subtasks</strong> (tiny, checkable steps).
        </p>
        <div className="bg-slate-50 border-2 border-slate-100 rounded-xl p-4">
          <p className="font-semibold text-slate-800">Example</p>
          <ul className="list-disc pl-5 text-slate-700 space-y-1 mt-1">
            <li>Task: “Build Login Page”</li>
            <li>Subtasks: “Design form”, “Wire API”, “Handle errors”, “Remember me”</li>
          </ul>
        </div>
      </Section>

      <Section icon={GitPullRequest} title="5) Stories vs Tasks" pill="Quick clarity">
        <p className="mb-2">
          A <strong>Story</strong> states a user goal (e.g., “As a student I can log in so
          I can access my courses”). A <strong>Task</strong> is the concrete work that
          implements it (e.g., “Login API”, “UI validation”). If you prefer, you can keep
          it simple and just write richer task descriptions.
        </p>
      </Section>

      <Section icon={Bug} title="6) Testers Report Bugs" pill="Quality loop">
        <p className="mb-3">
          When a task reaches <em>Ready for Testing</em>, testers try it. If something’s
          wrong, they report a <strong>Bug</strong> (title, steps, expected vs actual,
          severity, priority). You can also upload many bugs via an Excel sheet—the system
          reads it and creates them for you.
        </p>
        <p className="text-slate-600">
          Every bug is linked to both the <strong>task</strong> and the{" "}
          <strong>project</strong>, so it appears in the right places automatically.
        </p>
      </Section>

      <Section icon={Zap} title="7) Developers Fix Bugs" pill="Fast feedback">
        <p className="mb-2">
          Developers open <strong>Bugs to Fix</strong>, grouped by project. When a fix is
          done, mark the bug <strong>Fixed</strong>. The system records{" "}
          <em>who fixed it</em>.
        </p>
      </Section>

      <Section icon={ShieldCheck} title="8) Testers Verify or Reopen" pill="Close the loop">
        <p className="mb-2">
          Fixed bugs move to <strong>Bugs to Retest</strong>. Testers either{" "}
          <strong>Verify</strong> (bug is truly fixed → closed) or{" "}
          <strong>Reopen</strong> (still broken → back to devs).
        </p>
      </Section>

      <Section icon={FileText} title="9) See What’s Happening (Reports)" pill="Scoreboard">
        <p className="mb-3">
          Open <strong>Reports</strong> for project-wise summaries:{" "}
          <em>Open, Fixed, Verified, Reopen</em> plus severity & priority breakdowns. You
          can export to Excel for sharing.
        </p>
        <div className="flex flex-wrap gap-2">
          <Badge tone="red">Open</Badge>
          <Badge tone="green">Fixed</Badge>
          <Badge tone="green">Verified</Badge>
          <Badge tone="red">Reopen</Badge>
        </div>
      </Section>

      {/* Mini sprint example */}
      <div className="bg-white rounded-2xl border-2 border-slate-100 shadow-sm p-6">
        <div className="flex items-start gap-3 mb-3">
          <div className="p-2 rounded-xl bg-slate-900 text-white">
            <Info className="h-5 w-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Tiny Example (1-week sprint)</h3>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-slate-50 border-2 border-slate-100 rounded-xl p-4">
            <p className="font-semibold text-slate-800">Plan</p>
            <ul className="list-disc pl-5 text-slate-700 mt-1 space-y-1">
              <li>Project: OptGrad Website</li>
              <li>Backlog: Login Page, Course API, Dashboard Cards</li>
              <li>Sprint 1: Login Page + Course API</li>
            </ul>
          </div>
          <div className="bg-slate-50 border-2 border-slate-100 rounded-xl p-4">
            <p className="font-semibold text-slate-800">Progress</p>
            <ul className="list-disc pl-5 text-slate-700 mt-1 space-y-1">
              <li>Course API → Done</li>
              <li>Login Page → Ready for Testing → Bug reported → Fixed → Verified</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Quick links */}
      <div className="flex flex-wrap items-center gap-3">
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 text-white px-4 py-2 text-sm font-bold hover:bg-slate-800"
        >
          <Target className="h-4 w-4" />
          Create a Project
        </Link>
        <Link
          to="/backlog"
          className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold border-2 border-slate-200 hover:bg-slate-50"
        >
          <Layers className="h-4 w-4" />
          Open Backlog
        </Link>
        <Link
          to="/sprints"
          className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold border-2 border-slate-200 hover:bg-slate-50"
        >
          <ListChecks className="h-4 w-4" />
          Manage Sprints
        </Link>
        <Link
          to="/tasks"
          className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold border-2 border-slate-200 hover:bg-slate-50"
        >
          <CheckSquare className="h-4 w-4" />
          View Tasks
        </Link>
        <Link
          to="/reports"
          className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold border-2 border-slate-200 hover:bg-slate-50"
        >
          <FileText className="h-4 w-4" />
          View Reports
        </Link>
        <span className="ml-auto text-xs text-slate-400 flex items-center gap-1">
          <Share2 className="h-3 w-3" /> Tip: Bookmark this page for your team
        </span>
      </div>
    </div>
  );
};

export default AdminGuide;
