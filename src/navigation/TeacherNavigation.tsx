import { useEffect, useRef } from "react";
import groups from "./teacher-menu.json";
import "../../public/teacher-menu.css";

export function TeacherNavigation() {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node))
        ref.current.open = false;
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  return (
    <nav className="teacher-nav" aria-label="Chính">
      <a href="/">Trang chủ</a>
      <details
        className="teacher-menu"
        ref={ref}
        onToggle={(event) =>
          event.currentTarget
            .querySelector("summary")
            ?.setAttribute("aria-expanded", String(event.currentTarget.open))
        }
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") event.currentTarget.open = true;
        }}
        onPointerLeave={(event) => {
          if (
            event.pointerType === "mouse" &&
            !event.currentTarget.contains(document.activeElement)
          )
            event.currentTarget.open = false;
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node))
            event.currentTarget.open = false;
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary")?.focus();
          }
        }}
      >
        <summary aria-expanded="false">Giáo viên</summary>
        <div className="teacher-panel">
          {groups.map((group) => (
            <section key={group.title} aria-label={group.title}>
              <h2>{group.title}</h2>
              {group.links.map((link) => (
                <a key={link.href} href={link.href}>
                  {link.label}
                </a>
              ))}
            </section>
          ))}
        </div>
      </details>
    </nav>
  );
}
