import type { FormFeedback } from "@/lib/inputs";

type ActionResult<T> = {
  data?: T;
  error?: { code?: string };
};

export function bindEditorialForm<T extends FormFeedback>(
  form: HTMLFormElement,
  submit: (data: FormData) => Promise<ActionResult<T>>,
  onSuccess?: (result: T) => void,
  scope: HTMLElement = form,
) {
  const error = form.querySelector<HTMLElement>("[data-form-error]");
  const message = form.querySelector<HTMLElement>("[data-form-message]");
  const pending = form.querySelector<HTMLElement>("[data-form-pending]");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (scope.getAttribute("aria-busy") === "true") return;

    const data = new FormData(form, event.submitter);
    const buttons = Array.from(
      scope.querySelectorAll<HTMLButtonElement>("button[type=submit]:enabled"),
    );
    const unavailable =
      "Não foi possível concluir a operação. Tente novamente.";
    for (const button of buttons) button.disabled = true;
    scope.setAttribute("aria-busy", "true");
    if (error) error.hidden = true;
    if (message) message.hidden = true;
    if (pending) pending.hidden = false;

    let feedback: T | undefined;
    let failure: string | undefined;
    try {
      const result = await submit(data);
      if (result.error?.code === "UNAUTHORIZED") {
        window.location.replace("/login");
        return;
      }
      feedback = result.data;
      failure = feedback?.error ?? (result.error ? unavailable : undefined);
    } catch {
      failure = unavailable;
    }

    for (const button of buttons) button.disabled = false;
    scope.setAttribute("aria-busy", "false");
    if (pending) pending.hidden = true;
    if (failure) {
      if (error) {
        error.textContent = failure;
        error.hidden = false;
      }
    } else if (feedback) {
      if (feedback.redirectTo) {
        window.location.assign(feedback.redirectTo);
        return;
      }
      if (feedback.message && message) {
        message.textContent = feedback.message;
        message.hidden = false;
      }
      onSuccess?.(feedback);
    }
  });
}
