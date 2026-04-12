import { render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import InstructorDashboard from "@/pages/InstructorDashboard";

const navigateMock = vi.fn();
const authGetUserMock = vi.fn();

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

vi.mock("@/services/supabase", () => {
  const supabase = {
    auth: {
      getUser: (...args: unknown[]) => authGetUserMock(...args),
      signOut: vi.fn(),
    },
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: [], error: null }),
    }),
  };
  return { supabase };
});

describe("Access control", () => {
  beforeEach(() => {
    navigateMock.mockReset();
    authGetUserMock.mockReset();
  });

  it("redirects unauthenticated users away from instructor dashboard", async () => {
    authGetUserMock.mockResolvedValue({ data: { user: null } });

    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <InstructorDashboard />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith("/auth");
    });
  });

  it.todo("returns 403 when students call instructor-only API endpoints");
  it.todo("blocks unauthorized CSV export requests");
});
