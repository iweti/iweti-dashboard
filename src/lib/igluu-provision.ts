import { execFile } from "node:child_process";
import { isAbsolute } from "node:path";
import { formText, slugPattern, type FormFeedback } from "@/lib/inputs";

function settings(email: string | undefined) {
  const binary = process.env.IWETI_IGLUU_CLI;
  const database = process.env.IWETI_IGLUU_DATABASE_URL;
  const operators = process.env.IWETI_IGLUU_OPERATORS?.split(",").map((entry) =>
    entry.trim().toLowerCase(),
  );
  if (
    !binary ||
    !isAbsolute(binary) ||
    !database ||
    !email ||
    !operators?.includes(email.toLowerCase())
  ) {
    return null;
  }
  return { binary, database };
}

export function mayProvisionIgluu(email: string | undefined) {
  return settings(email) !== null;
}

function minute(value: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return -1;
  const [hour, minutes] = value.split(":").map(Number);
  return hour * 60 + minutes;
}

export async function provisionIgluu(
  form: FormData,
  email: string | undefined,
): Promise<FormFeedback> {
  const config = settings(email);
  if (!config) return { error: "Você não tem acesso a este provisionamento." };
  const password = form.get("ownerPassword");
  const slug = formText(form, "slug");
  const name = formText(form, "name");
  const address = formText(form, "address");
  const city = formText(form, "city");
  const ownerEmail = formText(form, "ownerEmail");
  const opensAt = minute(formText(form, "opensAt"));
  const closesAt = minute(formText(form, "closesAt"));
  const weekdays = Array.from(new Set(form.getAll("weekdays"))).map(Number);
  const duration = Number(formText(form, "duration"));
  const price = formText(form, "price");
  const priceCents = Math.round(Number(price.replace(",", ".")) * 100);
  const service = formText(form, "service");
  const professional = formText(form, "professional");
  if (
    typeof password !== "string" ||
    Buffer.byteLength(password) < 12 ||
    Buffer.byteLength(password) > 256 ||
    password.includes("\0") ||
    !slugPattern.test(slug) ||
    slug.length > 63 ||
    !name ||
    name.length > 120 ||
    address.length > 200 ||
    city.length > 120 ||
    !ownerEmail ||
    ownerEmail.length > 254 ||
    opensAt < 0 ||
    closesAt <= opensAt ||
    !weekdays.length ||
    weekdays.some((day) => !Number.isInteger(day) || day < 0 || day > 6) ||
    !service ||
    service.length > 120 ||
    !professional ||
    professional.length > 120 ||
    !Number.isInteger(duration) ||
    duration < 15 ||
    duration > 480 ||
    !/^\d{1,7}(?:[.,]\d{1,2})?$/.test(price)
  )
    return {
      error:
        "Confira os dados, o expediente, o serviço inicial e o acesso do dono.",
    };

  const setup = {
    business: { slug, name, address, city, opensAt, closesAt, weekdays },
    ownerEmail,
    staffAccountsEnabled: form.get("staffAccountsEnabled") === "on",
    services: [{ key: "inicial", name: service, duration, priceCents }],
    professionals: [{ name: professional, serviceKeys: ["inicial"] }],
  };
  const saved = await new Promise<boolean>((resolve) => {
    const child = execFile(
      config.binary,
      ["provision"],
      {
        timeout: 35_000,
        maxBuffer: 16_384,
        env: {
          IGLUU_DATABASE_URL: config.database,
          IGLUU_OWNER_PASSWORD: password,
        },
      },
      (error) => resolve(!error),
    );
    child.stdin?.on("error", () => resolve(false));
    child.stdin?.end(JSON.stringify(setup));
  });
  return saved
    ? { message: "Organização cadastrada no Igluu." }
    : {
        error:
          "Não foi possível cadastrar. Confira se o slug já existe, se a senha corresponde à conta do dono e se o serviço está disponível.",
      };
}
