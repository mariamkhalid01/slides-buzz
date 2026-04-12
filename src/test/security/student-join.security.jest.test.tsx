import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import StudentJoin from "@/pages/StudentJoin";

const navigateMock = vi.fn();
const toastErrorMock = vi.fn();

const sessionsSingleMock = vi.fn();
const studentsSingleMock = vi.fn();
const studentsInsertSingleMock = vi.fn();
const profilesMaybeSingleMock = vi.fn();
const authGetUserMock = vi.fn();

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

vi.mock("sonner", () => ({
  toast: {
    error: (...args: unknown[]) => toastErrorMock(...args),
    success: vi.fn(),
    info: vi.fn(),
    loading: vi.fn(),
  },
}));

vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  },
}));

vi.mock("@/services/supabase", () => {
  const supabase = {
    auth: {
      getUser: (...args: unknown[]) => authGetUserMock(...args),
    },
    from: (table: string) => {
      if (table === "sessions") {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          single: (...args: unknown[]) => sessionsSingleMock(...args),
        };
      }

      if (table === "students") {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          single: (...args: unknown[]) => studentsSingleMock(...args),
          insert: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({
              single: (...args: unknown[]) => studentsInsertSingleMock(...args),
            }),
          }),
        };
      }

      if (table === "profiles") {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          maybeSingle: (...args: unknown[]) => profilesMaybeSingleMock(...args),
        };
      }

      return {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn(),
      };
    },
  };

  return { supabase };
});

const setupBaseMocks = () => {
  navigateMock.mockReset();
  toastErrorMock.mockReset();
  sessionsSingleMock.mockReset();
  studentsSingleMock.mockReset();
  studentsInsertSingleMock.mockReset();
  profilesMaybeSingleMock.mockReset();
  authGetUserMock.mockReset();

  localStorage.clear();

  authGetUserMock.mockResolvedValue({ data: { user: null } });
  profilesMaybeSingleMock.mockResolvedValue({ data: null, error: null });
  studentsSingleMock.mockResolvedValue({ data: null, error: { message: "not found" } });
};

describe("Student Join security and validation", () => {
  beforeEach(() => {
    setupBaseMocks();
  });

  const fillRequiredFields = () => {
    fireEvent.change(screen.getByPlaceholderText("e.g. AEBR_1"), { target: { value: "AEBR_1" } });
    fireEvent.change(screen.getByPlaceholderText("Enter your name"), {
      target: { value: "Mariam" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter your student ID"), {
      target: { value: "ST123" },
    });
  };

  const renderPage = async () => {
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <StudentJoin />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(authGetUserMock).toHaveBeenCalled();
    });
  };

  it("denies invalid/expired session code", async () => {
    sessionsSingleMock.mockResolvedValue({ data: null, error: { message: "not found" } });

    await renderPage();

    fillRequiredFields();
    fireEvent.click(screen.getByRole("button", { name: /join session/i }));

    await waitFor(() => {
      expect(toastErrorMock).toHaveBeenCalledWith("Session not found. Check your code.");
    });
    expect(navigateMock).not.toHaveBeenCalledWith(expect.stringMatching(/\/student\/session\//));
  });

  it("blocks join when required fields are missing", async () => {
    await renderPage();

    fireEvent.click(screen.getByRole("button", { name: /join session/i }));

    await waitFor(() => {
      expect(toastErrorMock).toHaveBeenCalledWith("Please fill in all fields");
    });
    expect(sessionsSingleMock).not.toHaveBeenCalled();
  });

  it("rejects ended session code", async () => {
    sessionsSingleMock.mockResolvedValue({ data: { id: "s1", status: "ended" }, error: null });

    await renderPage();

    fillRequiredFields();
    fireEvent.click(screen.getByRole("button", { name: /join session/i }));

    await waitFor(() => {
      expect(toastErrorMock).toHaveBeenCalledWith("This session has already ended.");
    });
  });

  it("sanitizes potentially malicious code input", async () => {
    await renderPage();

    const codeInput = screen.getByPlaceholderText("e.g. AEBR_1") as HTMLInputElement;
    fireEvent.change(codeInput, {
      target: { value: "<script>alert('x')</script>' OR 1=1 -- AEBR_1" },
    });

    expect(codeInput.value).toMatch(/^[A-Z0-9_]*$/);
    expect(codeInput.value).not.toContain("<");
    expect(codeInput.value).not.toContain("'");
    expect(codeInput.value).not.toContain(" ");
  });

  it("handles duplicate names using student ID per session", async () => {
    sessionsSingleMock.mockResolvedValue({
      data: { id: "session-1", status: "active" },
      error: null,
    });
    studentsSingleMock.mockResolvedValue({ data: { id: "existing-student" }, error: null });

    await renderPage();

    fillRequiredFields();
    fireEvent.click(screen.getByRole("button", { name: /join session/i }));

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith("/student/session/session-1");
    });
    expect(studentsInsertSingleMock).not.toHaveBeenCalled();
  });
});
