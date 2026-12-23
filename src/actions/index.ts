import {
  ActionError,
  defineAction,
  type ActionAPIContext,
} from "astro:actions";
import { isDashboardOrigin, sessionEmail } from "@/lib/auth";
import { saveArticle } from "./blog";
import { markContact } from "./contato";
import { dispatchCampaign, editCampaign } from "./newsletter";

function authorize({ cookies, request }: ActionAPIContext) {
  if (!isDashboardOrigin(request.headers.get("origin"))) {
    throw new ActionError({ code: "FORBIDDEN" });
  }
  const email = sessionEmail(cookies);
  if (!email) throw new ActionError({ code: "UNAUTHORIZED" });
  return email;
}

export const server = {
  saveArticle: defineAction({
    accept: "form",
    handler: (form, context) => {
      authorize(context);
      return saveArticle(form);
    },
  }),
  editCampaign: defineAction({
    accept: "form",
    handler: (form, context) => {
      authorize(context);
      return editCampaign(form);
    },
  }),
  dispatchCampaign: defineAction({
    accept: "form",
    handler: (form, context) => dispatchCampaign(form, authorize(context)),
  }),
  markContact: defineAction({
    accept: "form",
    handler: (form, context) => {
      authorize(context);
      return markContact(form);
    },
  }),
};
