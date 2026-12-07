import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useIsMobile } from "@/hooks/use-mobile";

afterEach(() => vi.restoreAllMocks());

describe("useIsMobile", () => {
  it("detects a mobile viewport and updates when it becomes desktop", () => {
    const width = vi.spyOn(window, "innerWidth", "get").mockReturnValue(767);
    let onChange: (() => void) | undefined;
    const removeEventListener = vi.fn();
    const matchMedia = vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
      matches: true,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn((_event, listener) => {
        onChange = listener as () => void;
      }),
      removeEventListener,
      dispatchEvent: vi.fn(() => true),
    }));

    const { result, unmount } = renderHook(() => useIsMobile());
    expect(result.current).toBe(true);
    expect(matchMedia).toHaveBeenCalledWith("(max-width: 767px)");

    width.mockReturnValue(768);
    act(() => onChange?.());
    expect(result.current).toBe(false);

    unmount();
    expect(removeEventListener).toHaveBeenCalledWith("change", onChange);
  });
});