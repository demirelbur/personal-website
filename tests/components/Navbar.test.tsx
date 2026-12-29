import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Navbar } from "@/components/layout/Navbar";
import { ThemeProvider } from "@/lib/theme";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

beforeEach(() => {
  localStorage.clear();
  document.documentElement.setAttribute("data-theme", "dark");
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
});

describe("navigation theme control", () => {
  it("supports Enter and Space, saves the choice, and keeps focus on the control", async () => {
    const user = userEvent.setup();
    render(<ThemeProvider><Navbar /></ThemeProvider>);
    const toggle = screen.getByRole("button", { name: "Switch to light mode" });
    toggle.focus();

    await user.keyboard("{Enter}");
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(localStorage.getItem("theme")).toBe("light");
    expect(screen.getByRole("button", { name: "Switch to dark mode" })).toHaveFocus();

    await user.keyboard(" ");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(screen.getByRole("button", { name: "Switch to light mode" })).toHaveFocus();
  });

  it("restores the saved theme and updates the button label", () => {
    localStorage.setItem("theme", "light");
    render(<ThemeProvider><Navbar /></ThemeProvider>);
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(screen.getByRole("button", { name: "Switch to dark mode" })).toBeInTheDocument();
  });

  it("reports whether the mobile navigation is expanded", async () => {
    const user = userEvent.setup();
    render(<ThemeProvider><Navbar /></ThemeProvider>);
    const toggle = screen.getByRole("button", { name: "Toggle menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById(toggle.getAttribute("aria-controls")!)).toBeInTheDocument();
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});
