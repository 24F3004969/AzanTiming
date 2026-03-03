import {Method} from "./prayer_enums/Method";
import {Institution} from "./prayer_enums/Institution";
export type UtcLabel = string;

/** Internal Y-M-D structure, 1-based month. */
interface YMD {
    year: number;
    month: number; // 1..12
    day: number;   // 1..31
}

/** Helpers */

function toRadians(deg: number): number {
    return (deg * Math.PI) / 180;
}
function toDegrees(rad: number): number {
    return (rad * 180) / Math.PI;
}

/** Normalize angle into [0, 360). */
function resetAngle(a: number): number {
    a = a - 360 * Math.floor(a / 360);
    return a < 0 ? a + 360 : a;
}

/** Parse "UTC±HH:MM" to decimal hours (e.g., "UTC+05:30" → 5.5; "UTC-04:30" → -4.5) */
export function utcLabelToOffsetHours(label: UtcLabel): number {
    const m = /^UTC([+-])(\d{2}):(\d{2})$/.exec(label);
    if (!m) throw new Error(`Invalid UTC label: ${label}`);
    const sign = m[1] === "-" ? -1 : 1;
    const h = Number(m[2]);
    const min = Number(m[3]);
    return sign * (h + min / 60);
}

/** Same as above but in minutes. */
export function utcLabelToOffsetMinutes(label: UtcLabel): number {
    const hours = utcLabelToOffsetHours(label);
    return Math.round(hours * 60);
}

/** Current Y-M-D in a fixed UTC offset (using UTC getters after shifting) */
function nowYMDForUtcLabel(label: UtcLabel): YMD {
    const offsetMin = utcLabelToOffsetMinutes(label);
    const nowUtcMs = Date.now();
    const localMs = nowUtcMs + offsetMin * 60_000;
    const d = new Date(localMs);
    // Use UTC getters to avoid host timezone interference after shifting
    return {
        year: d.getUTCFullYear(),
        month: d.getUTCMonth() + 1,
        day: d.getUTCDate(),
    };
}

/** Day-of-year (1..366) for the given YMD */
function dayOfYear(ymd: YMD): number {
    const start = Date.UTC(ymd.year, 0, 1);
    const cur = Date.UTC(ymd.year, ymd.month - 1, ymd.day);
    return Math.floor((cur - start) / 86_400_000) + 1;
}

/** Julian Day Number (integer) for 00:00 UTC of given YMD.
 Matches java.time.temporal.JulianFields.JULIAN_DAY for LocalDate. */
function julianDayNumber(ymd: YMD): number {
    // JDN at Unix epoch 1970-01-01 00:00:00 UTC is 2440588
    const ms = Date.UTC(ymd.year, ymd.month - 1, ymd.day);
    return Math.floor(ms / 86_400_000) + 2440588;
}

/** Core class */
export class PrayerTime {
    private longitude = 0;
    private latitude = 0;
    private offSetTime = 0; // decimal hours
    private ymd: YMD;

    private method: Method = Method.Standard_Method;
    private institution: Institution;

    constructor(
        latitude: number,
        longitude: number,
        timeZoneLabel: UtcLabel, // e.g., "UTC+05:30"
        institution: Institution
    ) {
        this.longitude = longitude;
        this.latitude = latitude;
        this.ymd = nowYMDForUtcLabel(timeZoneLabel);
        this.offSetTime = utcLabelToOffsetHours(timeZoneLabel);
        this.institution = institution;
    }


    /** EOT: Equation of Time (hours). Mirrors your Java logic incl. March 20–22 overrides. */
    public getEOT(): number {
        const DAY = julianDayNumber(this.ymd) - 2451545;

        const m = 357.529 + 0.98560028 * DAY;
        const n = 280.459 + 0.98564736 * DAY;
        const GRADIANT = resetAngle(m);
        const q = resetAngle(n);
        const L = resetAngle(
            q +
            1.915 * Math.sin(toRadians(GRADIANT)) +
            0.02 * Math.sin(toRadians(2 * GRADIANT))
        );
        const e = 23.439 - 0.00000036 * DAY;

        const RA = resetAngle(
            toDegrees(Math.atan2(Math.cos(toRadians(e)) * Math.sin(toRadians(L)), Math.cos(toRadians(L))))
        );

        // Java special-case around March equinox
        if (this.getMonthValue() === 3) {
            const d = this.getDayOfMonth();
            if (d === 20) return -7.366666666666667 / 60; // hours
            if (d === 21 || d === 22) return -7.066666666666667 / 60; // hours
        }
        return (q - RA) / 15;
    }

    /** Normalize [1..12] month value from stored YMD */
    private getMonthValue(): number {
        return this.ymd.month;
    }
    private getDayOfMonth(): number {
        return this.ymd.day;
    }

    /** Declination (degrees) — same approximation as your Java code. */
    private getDeclination(): number {
        const doy = dayOfYear(this.ymd);
        return -23.45 * Math.cos(toRadians((360 / 365) * (doy + 10)));
    }

    /** Hour angle (degrees) for a given sun altitude `angle` (degrees; e.g., -0.833 for sunset) */
    public getHourAngle(angle: number): number {
        const dec = this.getDeclination();
        return toDegrees(
            Math.acos(
                (Math.sin(toRadians(angle)) -
                    Math.sin(toRadians(dec)) * Math.sin(toRadians(this.latitude))) /
                (Math.cos(toRadians(dec)) * Math.cos(toRadians(this.latitude)))
            )
        );
    }

    /** Local solar noon (Dhuhr) as decimal hours of local clock time. */
    public getDuhurTime(): number {
        return 12 + this.offSetTime - this.longitude / 15 - this.getEOT();
    }

    /** Asr time (decimal hours), Standard vs Hanafi per your Java method. */
    public getAsrTime(): number {
        const dec = this.getDeclination();
        const absTerm = Math.abs(dec - this.latitude);
        if (this.method === Method.Standard_Method) {
            // Matches Java: atan(1 / (1 + tan(abs(...))))
            const angle = toDegrees(Math.atan(1 / (1 + Math.tan(toRadians(absTerm)))));
            return this.getDuhurTime() + this.getHourAngle(angle) / 15;
        } else {
            // Hanafi: atan(1 / (2 + tan(abs(...))))
            const angle = toDegrees(Math.atan(1 / (2 + Math.tan(toRadians(absTerm)))));
            return this.getDuhurTime() + this.getHourAngle(angle) / 15;
        }
    }

    /** Maghrib = Dhuhr + H/15 for sun at -0.833° */
    public getMaghribTime(): number {
        return this.getDuhurTime() + this.getHourAngle(-0.833) / 15;
    }

    /** Isha per institution: fixed minutes for Umm al-Qura; else twilight angle. */
    public getIshaTime(): number {
        if (this.institution.institutionName === "Umm_Al_Qura_University_Mecca") {
            return this.getMaghribTime() + 92 / 60;
        }
        if (this.institution.ishaAngle == null) {
            throw new Error("Isha angle is not defined for this institution.");
        }
        return this.getDuhurTime() + this.getHourAngle(this.institution.ishaAngle) / 15;
    }

    /** Fajr = Dhuhr - H/15 for twilight angle. */
    public getFajirTime(): number {
        return this.getDuhurTime() - this.getHourAngle(this.institution.fajrAngle) / 15;
    }

    /** Getters/setters (parity with Java) */

    public getDate(): Date {
        // Return a Date at 00:00 in the *target* offset (as a UTC Date object).
        // If you need to show it in local OS zone, format accordingly.
        const ms = Date.UTC(this.ymd.year, this.ymd.month - 1, this.ymd.day);
        return new Date(ms);
    }

    public setDate(date: Date): void {
        // Interpret date as UTC midnight (for deterministic behavior)
        this.ymd = {
            year: date.getUTCFullYear(),
            month: date.getUTCMonth() + 1,
            day: date.getUTCDate(),
        };
    }

    public getLongitude(): number {
        return this.longitude;
    }
    public setLongitude(longitude: number): void {
        this.longitude = longitude;
    }

    public getLatitude(): number {
        return this.latitude;
    }
    public setLatitude(latitude: number): void {
        this.latitude = latitude;
    }

    public getOffSetTime(): number {
        return this.offSetTime;
    }
    public setOffSetTime(offSetTime: number): void {
        this.offSetTime = offSetTime;
    }

    public getMethod(): Method {
        return this.method;
    }
    public setMethod(method: Method): void {
        this.method = method;
    }

    public getInstitution(): Institution {
        return this.institution;
    }
    public setInstitution(inst: Institution): void {
        this.institution = inst;
    }
}
