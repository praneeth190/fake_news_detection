import FollowUp from './components/FollowUp';
import { act, fireEvent, render, screen } from "@testing-library/react";
import Library from "./components/Library";
import { reportText } from "./components/NewsChecker";
import api from "./utils/api";
import LandingPage from "./components/LandingPage";

jest.mock("./utils/api", () => ({ post: jest.fn() }));

test("an example fills the checker and can be cleared", () => {
  render(<LandingPage />);
  const input = screen.getByRole("textbox", { name: "Claim to check" });
  fireEvent.click(screen.getByText("Honey never spoils"));
  expect(input).toHaveValue("Honey never spoils");
  fireEvent.click(screen.getByRole("button", { name: "Clear" }));
  expect(input).toHaveValue("");
});

test("cancelling a pending check restores the editable claim", () => {
  api.post.mockReturnValueOnce(new Promise(() => {}));
  render(<LandingPage />);
  fireEvent.click(screen.getByText("Honey never spoils"));
  fireEvent.click(screen.getByRole("button", { name: "Check fact" }));
  const signal = api.post.mock.calls[0][2].signal;
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(signal.aborted).toBe(true);
  expect(screen.getByRole("textbox")).not.toHaveAttribute("readonly");
  expect(screen.getByRole("textbox")).toHaveValue("Honey never spoils");
});

test("search combines source URLs with verdict filters", () => {
  const report = {claim: "A claim", result: "True", confidence: 80,
    sources: [{url: "https://example.org/article", title: "Example article"}]};
  render(<Library recent={[report]} saved={[]} />);
  fireEvent.change(screen.getByRole("searchbox"), {target: {value: "EXAMPLE.org"}});
  expect(screen.getByText("A claim")).toBeInTheDocument();
  fireEvent.change(screen.getByRole("combobox"), {target: {value: "False"}});
  expect(screen.getByText("No matching reports.")).toBeInTheDocument();
  expect(reportText(report)).toContain("Example article\nhttps://example.org/article");
});

test("Telugu dictation fills the editable field without sending it", () => {
  const mic = { start: jest.fn(), abort: jest.fn() };
  window.SpeechRecognition = jest.fn(() => mic);
  try {
    render(<LandingPage />);
    fireEvent.change(screen.getByLabelText("Response and voice language"), {target: {value: "Telugu"}});
    fireEvent.click(screen.getByText("Speak"));
    expect(mic.lang).toBe("te-IN");
    expect(screen.getByText("Check fact")).toBeDisabled();
    act(() => mic.onresult({results: [[{transcript: "భారతదేశ రాజధాని న్యూఢిల్లీ"}]]}));
    expect(screen.getByRole("textbox")).toHaveValue("భారతదేశ రాజధాని న్యూఢిల్లీ");
    expect(api.post).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Speak"));
    act(() => mic.onerror({error: "not-allowed"}));
    expect(screen.getByText(/Microphone blocked/)).toBeInTheDocument();
    expect(screen.getByRole("textbox")).not.toHaveAttribute("readonly");
  } finally {
    delete window.SpeechRecognition;
  }
});

test("unavailable speech recognition keeps text entry available", () => {
  render(<LandingPage />);
  fireEvent.click(screen.getByText("Speak"));
  expect(screen.getByText(/unavailable in this browser/)).toBeInTheDocument();
  expect(screen.getByRole("textbox")).not.toHaveAttribute("readonly");
});

test("follow-ups include the report evidence and recent conversation", async () => {
  const sources = [{title: "Evidence", url: "https://example.org", excerpt: "Example"}];
  const data = {claim: "A claim", result: "Misleading", explanation: "Missing context", sources};
  render(<FollowUp data={data} language="Hindi" />);
  api.post.mockResolvedValueOnce({data: {answer: "साक्ष्य [1]"}})
    .mockResolvedValueOnce({data: {answer: "उत्तर"}});
  const ask = question => {
    fireEvent.change(screen.getByRole("textbox"), {target: {value: question}});
    fireEvent.click(screen.getByText("Ask"));
  };
  ask("Why?");
  expect(await screen.findByRole("link")).toHaveAttribute("href", sources[0].url);
  ask("Explain further");
  await screen.findByText("उत्तर");
  expect(api.post).toHaveBeenLastCalledWith("/follow-up", expect.objectContaining({
    query: data.claim, sources, language: "Hindi",
    history: [{question: "Why?", answer: "साक्ष्य [1]"}]
  }), expect.anything());
});
