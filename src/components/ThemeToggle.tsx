import { Moon, Sun } from "lucide-react"
import { useTheme } from "../context/useTheme"

export function ThemeToggle() {
    // Branch on the RESOLVED theme, not the stored preference: a "system"
    // preference would otherwise always toggle as if the site were light.
    const { resolvedTheme, setTheme } = useTheme()

    return (
        <button
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--csc-line)] bg-transparent text-[var(--csc-ink)] transition-all duration-300 hover:border-[var(--csc-line-strong)] hover:bg-[var(--csc-surface)] focus-ring"
            aria-label="Toggle theme"
            aria-pressed={resolvedTheme === "dark"}
        >
            <Sun className="h-[1.05rem] w-[1.05rem] rotate-0 scale-100 transition-all duration-300 dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute inset-0 m-auto h-[1.05rem] w-[1.05rem] rotate-90 scale-0 transition-all duration-300 dark:rotate-0 dark:scale-100" />
            <span className="sr-only">Toggle theme</span>
        </button>
    )
}
