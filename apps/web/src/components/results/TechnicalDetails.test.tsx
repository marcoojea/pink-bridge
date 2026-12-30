import { cleanup, render, screen } from "@testing-library/react";
import { groupFindings } from "@pink-bridge/shared";
import { afterEach, describe, expect, it } from "vitest";
import { makeFinding } from "../../test/fixtures.js";
import { TechnicalDetails } from "./TechnicalDetails.js";

afterEach(cleanup);

describe("TechnicalDetails", () => {
  it("enseña una vez el texto de cada error cuando el problema junta varios", () => {
    const [group] = groupFindings(
      ["404 /a.png", "404 /b.png"].map((description, index) =>
        makeFinding({ id: String(index), ruleId: "qa-resource-error", description }),
      ),
    );
    if (!group) throw new Error("faltan datos");
    render(<TechnicalDetails group={group} review={undefined} />);
    expect(screen.getAllByText(/404 \/a\.png/)).toHaveLength(1);
    expect(screen.getAllByText(/404 \/b\.png/)).toHaveLength(1);
  });
});
