import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { CAREER_TOOLS } from "@/lib/tools";

describe("DashboardView", () => {
  it("renders the hero banner and all 4 AI career tools", () => {
    render(<DashboardView recentItems={[]} />);

    expect(
      screen.getByRole("heading", { name: /AI Career Coach Agent/i })
    ).toBeInTheDocument();

    for (const tool of CAREER_TOOLS) {
      expect(screen.getByText(tool.title)).toBeInTheDocument();
      expect(screen.getByText(tool.ctaLabel)).toBeInTheDocument();
    }

    expect(screen.getByText(/No career sessions yet/i)).toBeInTheDocument();
  });
});
