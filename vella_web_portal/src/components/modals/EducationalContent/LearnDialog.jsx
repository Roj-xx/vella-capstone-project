import { useId, useLayoutEffect, useRef } from "react";
import { FiBookOpen, FiX } from "react-icons/fi";
import { useIsPresent } from "framer-motion";

let openCount = 0;
let originalOverflow = "";
export default function LearnDialog({
  title,
  close,
  dismiss = close,
  children,
  subtitle,
  footer,
  wide,
  glass,
  narrow,
}) {
  const ref = useRef(null),
    heading = useId(),
    present = useIsPresent();
  useLayoutEffect(() => {
    const dialog = ref.current,
      trigger = document.activeElement,
      body = document.body;
    if (openCount++ === 0) originalOverflow = body.style.overflow;
    body.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      dialog.close();
      if (--openCount === 0) body.style.overflow = originalOverflow;
      trigger?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={heading}
      data-leaving={!present}
      inert={!present}
      onCancel={(e) => {
        e.preventDefault();
        if (present) dismiss();
      }}
      className={
        "learn-dialog m-auto max-h-[92dvh] w-[95vw] overflow-y-auto overscroll-contain rounded-[28px] font-sans p-0 text-slate-800 shadow-2xl " +
        (glass
          ? "learn-dialog-glass max-w-[460px] border border-white/60"
          : "bg-white " + (wide
            ? "max-w-4xl"
            : narrow
              ? "max-w-[425px]"
              : "max-w-2xl"))
      }
    >
      <header className={"sticky top-0 z-10 flex items-center justify-between border-b px-5 py-4 sm:px-7 " + (glass ? "border-white/70 bg-white/45 backdrop-blur-xl" : "border-slate-100 bg-white")}><div>
        <h2 id={heading} className={"flex items-center gap-3 font-bold tracking-tight "+(subtitle?"text-2xl":"text-lg")}>{!subtitle && <span className="grid size-10 shrink-0 place-items-center rounded-full border border-red-100 bg-red-50 text-red-600"><FiBookOpen aria-hidden="true" /></span>}
          {title}
        </h2>{subtitle && <p className="mt-1 text-sm font-semibold text-slate-500">{subtitle}</p>}</div>
        <button
          type="button"
          aria-label="Close dialog"
          onClick={close}
          className="grid size-9 shrink-0 place-items-center rounded-xl bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
        >
          <FiX aria-hidden="true" />
        </button>
      </header>
      <div className={narrow ? "p-2" : subtitle ? "space-y-5 px-5 py-5 sm:px-7" : "space-y-4 p-5"}>{children}</div>
      {footer}
    </dialog>
  );
}
