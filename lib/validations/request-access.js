import { z } from "zod";

/**
 * Exact 138 timezone options extracted verbatim from counterpart
 * coe.ivaluegroup.com #requestAccessForm (#requestedTimezone).
 */
export const COUNTERPART_TIMEZONES = [
  "(UTC-12:00) International Date Line West",
  "(UTC-11:00) Coordinated Universal Time-11",
  "(UTC-10:00) Hawaii",
  "(UTC-10:00) Aleutian Islands",
  "(UTC-09:00) Alaska",
  "(UTC-09:30) Marquesas Islands",
  "(UTC-09:00) Coordinated Universal Time-09",
  "(UTC-08:00) Baja California",
  "(UTC-08:00) Coordinated Universal Time-08",
  "(UTC-08:00) Pacific Time (US & Canada)",
  "(UTC-07:00) Arizona",
  "(UTC-07:00) La Paz, Mazatlan",
  "(UTC-07:00) Mountain Time (US & Canada)",
  "(UTC-07:00) Yukon",
  "(UTC-06:00) Central America",
  "(UTC-06:00) Central Time (US & Canada)",
  "(UTC-06:00) Easter Island",
  "(UTC-06:00) Guadalajara, Mexico City, Monterrey",
  "(UTC-06:00) Saskatchewan",
  "(UTC-05:00) Bogota, Lima, Quito, Rio Branco",
  "(UTC-05:00) Chetumal",
  "(UTC-05:00) Eastern Time (US & Canada)",
  "(UTC-05:00) Haiti",
  "(UTC-05:00) Havana",
  "(UTC-05:00) Indiana (East)",
  "(UTC-05:00) Turks and Caicos",
  "(UTC-04:00) Atlantic Time (Canada)",
  "(UTC-04:00) Caracas",
  "(UTC-04:00) Cuiaba",
  "(UTC-04:00) Georgetown, La Paz, Manaus, San Juan",
  "(UTC-04:00) Santiago",
  "(UTC-03:30) Newfoundland ",
  "(UTC-03:00) Araguaina",
  "(UTC-03:00) Asuncion",
  "(UTC-03:00) Brasilia",
  "(UTC-03:00) Cayenne, Fortaleza",
  "(UTC-03:00) City of Buenos Aires",
  "(UTC-03:00) Montevideo",
  "(UTC-03:00) Punta Arenas",
  "(UTC-03:00) Saint Pierre and Miquelon",
  "(UTC-03:00) Salvador",
  "(UTC-02:00) Coordinated Universal Time-02",
  "(UTC-02:00) Greenland",
  "(UTC-01:00) Azores",
  "(UTC-01:00) Cabo Verde Is.",
  "(UTC) Coordinated Universal Time",
  "(UTC+00:00) Dublin, Edinburgh, Lisbon, London",
  "(UTC+00:00) Monrovia, Reykjavik",
  "(UTC+00:00) Sao Tome",
  "(UTC+01:00) Casablanca",
  "(UTC+01:00) Amsterdam, Berlin, Bern, Rome, Stockholm, Vienna",
  "(UTC+01:00) Belgrade, Bratislava, Budapest, Ljubljana, Prague",
  "(UTC+01:00) Brussels, Copenhagen, Madrid, Paris",
  "(UTC+01:00) Sarajevo, Skopje, Warsaw, Zagreb",
  "(UTC+01:00) West Central Africa",
  "(UTC+02:00) Athens, Bucharest",
  "(UTC+02:00) Beirut",
  "(UTC+02:00) Cairo",
  "(UTC+02:00) Chisinau",
  "(UTC+02:00) Gaza, Hebron",
  "(UTC+02:00) Harare, Pretoria",
  "(UTC+02:00) Helsinki, Kyiv, Riga, Sofia, Tallinn, Vilnius",
  "(UTC+02:00) Jerusalem",
  "(UTC+02:00) Juba",
  "(UTC+02:00) Kaliningrad",
  "(UTC+02:00) Khartoum",
  "(UTC+02:00) Tripoli",
  "(UTC+02:00) Windhoek",
  "(UTC+03:00) Amman",
  "(UTC+03:00) Baghdad",
  "(UTC+03:00) Damascus",
  "(UTC+03:00) Istanbul",
  "(UTC+03:00) Kuwait, Riyadh",
  "(UTC+03:00) Minsk",
  "(UTC+03:00) Moscow, St. Petersburg",
  "(UTC+03:00) Nairobi",
  "(UTC+03:00) Volgograd",
  "(UTC+03:30) Tehran",
  "(UTC+04:00) Abu Dhabi, Muscat",
  "(UTC+04:00) Astrakhan, Ulyanovsk",
  "(UTC+04:00) Baku",
  "(UTC+04:00) Izhevsk, Samara",
  "(UTC+04:00) Port Louis",
  "(UTC+04:00) Saratov",
  "(UTC+04:00) Tbilisi",
  "(UTC+04:00) Yerevan",
  "(UTC+04:30) Kabul",
  "(UTC+05:00) Ashgabat, Tashkent",
  "(UTC+05:00) Astana",
  "(UTC+05:00) Ekaterinburg",
  "(UTC+05:00) Islamabad, Karachi",
  "(UTC+05:30) Chennai, Kolkata, Mumbai, New Delhi",
  "(UTC+05:30) Sri Jayawardenepura",
  "(UTC+05:45) Kathmandu",
  "(UTC+06:00) Bishkek",
  "(UTC+06:00) Dhaka",
  "(UTC+06:00) Omsk",
  "(UTC+07:00) Bangkok, Hanoi, Jakarta",
  "(UTC+07:00) Barnaul, Gorno-Altaysk",
  "(UTC+07:00) Hovd",
  "(UTC+07:00) Krasnoyarsk",
  "(UTC+07:00) Novosibirsk",
  "(UTC+07:00) Tomsk",
  "(UTC+08:00) Beijing, Chongqing, Hong Kong, Urumqi",
  "(UTC+08:00) Irkutsk",
  "(UTC+08:00) Kuala Lumpur, Singapore",
  "(UTC+08:00) Perth",
  "(UTC+08:00) Taipei",
  "(UTC+08:00) Ulaanbaatar",
  "(UTC+08:45) Eucla",
  "(UTC+09:00) Chita",
  "(UTC+09:00) Osaka, Sapporo, Tokyo",
  "(UTC+09:00) Pyongyang",
  "(UTC+09:00) Seoul",
  "(UTC+09:00) Yakutsk",
  "(UTC+09:30) Adelaide",
  "(UTC+09:30) Darwin",
  "(UTC+10:00) Brisbane",
  "(UTC+10:00) Canberra, Melbourne, Sydney",
  "(UTC+10:00) Guam, Port Moresby",
  "(UTC+10:00) Hobart",
  "(UTC+10:00) Vladivostok",
  "(UTC+10:30) Lord Howe Island",
  "(UTC+11:00) Bougainville Island",
  "(UTC+11:00) Chokurdakh",
  "(UTC+11:00) Magadan",
  "(UTC+11:00) Norfolk Island",
  "(UTC+11:00) Sakhalin",
  "(UTC+11:00) Solomon Is., New Caledonia",
  "(UTC+12:00) Anadyr, Petropavlovsk-Kamchatsky",
  "(UT-12:00) Auckland, Wellington",
  "(UTC+12:00) Coordinated Universal Time+12",
  "(UTC+12:00) Fiji",
  "(UTC+12:45) Chatham Islands",
  "(UTC+13:00) Coordinated Universal Time+13",
  "(UTC+13:00) Nuku'alofa",
  "(UTC+13:00) Samoa",
  "(UTC+14:00) Kiritimati Island"
];

const NORMALIZED_TIMEZONE_SET = new Set(
  COUNTERPART_TIMEZONES.map((tz) => tz.trim())
);

export const ACCESS_TYPES = ["Demo", "Evaluation"];

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function pad2(n) {
  return String(n).padStart(2, "0");
}

/**
 * Returns YYYY-MM-DD for (today + 2 days), matching counterpart min date rule.
 */
export function getMinAccessDate(baseDate = new Date()) {
  const min = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + 2
  );
  return `${min.getFullYear()}-${pad2(min.getMonth() + 1)}-${pad2(min.getDate())}`;
}

/**
 * Formats a Date into MySQL requestedDate string format: "YYYY-MM-DD HH:mm:ss".
 */
export function formatMySqlDateTime(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

function parseIsoDateStrict(value) {
  if (!DATE_REGEX.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  if (
    dt.getFullYear() !== y ||
    dt.getMonth() !== m - 1 ||
    dt.getDate() !== d
  ) {
    return null;
  }
  dt.setHours(0, 0, 0, 0);
  return dt;
}

/**
 * Strict Zod validation schema for Request Access form submissions.
 * Matches exact counterpart form fields and MySQL requesteduserlist columns.
 * Security fix: `.strict()` rejects any unexpected/spoofed keys (e.g. `privacyPolicyAcceptedAt`, `status`).
 */
export const requestAccessSchema = z
  .object({
    userName: z
      .string({ error: "Full Name is required." })
      .trim()
      .min(2, "Full Name must be at least 2 characters.")
      .max(255, "Full Name cannot exceed 255 characters."),

    userEmail: z
      .string({ error: "Email Address is required." })
      .trim()
      .email("Please enter a valid email address.")
      .max(255, "Email Address cannot exceed 255 characters."),

    organizationName: z
      .string({ error: "Organization Name is required." })
      .trim()
      .min(2, "Organization Name must be at least 2 characters.")
      .max(255, "Organization Name cannot exceed 255 characters."),

    countryName: z
      .string({ error: "Country Name is required." })
      .trim()
      .min(2, "Country Name must be at least 2 characters.")
      .max(225, "Country Name cannot exceed 225 characters."),

    timezone: z
      .string({ error: "Timezone is required." })
      .trim()
      .min(1, "Please select a timezone.")
      .max(225, "Timezone cannot exceed 225 characters.")
      .refine((val) => NORMALIZED_TIMEZONE_SET.has(val), {
        message: "Please select a valid timezone from the list."
      }),

    startDate: z
      .string({ error: "Access Start Date is required." })
      .trim()
      .regex(DATE_REGEX, "Access Start Date must be in YYYY-MM-DD format."),

    endDate: z
      .string({ error: "Access End Date is required." })
      .trim()
      .regex(DATE_REGEX, "Access End Date must be in YYYY-MM-DD format."),

    accessType: z.enum(["Demo", "Evaluation"], {
      error: "Please select an Access Purpose (Demo or Evaluation)."
    }),

    comments: z
      .string({ error: "Reason for Access is required." })
      .trim()
      .min(5, "Please describe your reason for access (at least 5 characters).")
      .max(2000, "Reason for Access cannot exceed 2000 characters."),

    contentID: z
      .string()
      .trim()
      .max(255, "Content ID cannot exceed 255 characters.")
      .regex(/^\d*$/, "Content ID must be a numeric identifier.")
      .optional()
      .default(""),

    contentIdKey: z
      .string()
      .trim()
      .max(255, "Content key cannot exceed 255 characters.")
      .regex(/^[A-Za-z0-9_-]*$/, "Content key contains invalid characters.")
      .optional()
      .default(""),

    // Server-enforced Privacy Policy consent flag (timestamp & version are assigned server-side only)
    privacyPolicyAccepted: z
      .boolean({ error: "You must accept the Privacy Policy to submit your request." })
      .refine((val) => val === true, {
        message: "You must accept the Privacy Policy to submit your request."
      })
  })
  .strict()
  .superRefine((data, ctx) => {
    const startDt = parseIsoDateStrict(data.startDate);
    if (!startDt) {
      ctx.addIssue({
        code: "custom",
        path: ["startDate"],
        message: "Access Start Date is not a valid calendar date."
      });
      return;
    }

    const minStartStr = getMinAccessDate();
    const minStartDt = parseIsoDateStrict(minStartStr);
    if (minStartDt && startDt < minStartDt) {
      ctx.addIssue({
        code: "custom",
        path: ["startDate"],
        message: `Access Start Date must be on or after ${minStartStr} (at least 2 days ahead).`
      });
    }

    const endDt = parseIsoDateStrict(data.endDate);
    if (!endDt) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Access End Date is not a valid calendar date."
      });
      return;
    }

    if (endDt < startDt) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Access End Date must be on or after the Access Start Date."
      });
    }
  });

export default requestAccessSchema;
