// prayer/SalahTime.ts
/**
 * Copyright (C) 2021-22 Helal Anwar
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 */

import {PrayerTime} from './PrayerTime';
import {Time} from './Time';
import {Institution} from './prayer_enums/Institution';
import {IslamicMonths} from './prayer_enums/IslamicMonths';
import {IslamicWeek} from './prayer_enums/IslamicWeek';
import {TimeZones} from './prayer_enums/TimeZones';

/**
 * If your project already exports Prayers from index.ts, you can import it:
 *   import { Prayers } from './index';
 * Otherwise, define it here to match the Java enum:
 */
export enum Prayers {
    Fajir = 'Fajir',
    Duhur = 'Duhur',
    Asr = 'Asr',
    Jumuah = 'Jumuah',
    Maghrib = 'Maghrib',
    Isha = 'Isha',
    Tahajjud = 'Tahajjud',
}

type HM = [hours: number, minutes: number];

function minutesOfDay(t: Date): number {
    return t.getHours() * 60 + t.getMinutes();
}

function todayAt(h: number, m: number): Date {
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d;
}

function format12(t: Date): string {
    return new Intl.DateTimeFormat('en', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    }).format(t);
}

/**
 * Helper: ISO date string "YYYY-MM-DD" for a Date.
 */
function isoDateOnly(d: Date): string {
    const y = d.getFullYear();
    const m = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${day}`;
}

/**
 * Helper: Islamic (Hijri) Y, M, D using Intl API (no external deps).
 */
function islamicYMDFromDate(d: Date): { year: number; month: number; day: number } {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic', {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
    });
    const parts = fmt.formatToParts(d);
    const y = Number(parts.find(p => p.type === 'year')?.value);
    const m = Number(parts.find(p => p.type === 'month')?.value);
    const day = Number(parts.find(p => p.type === 'day')?.value);
    return {year: y, month: m, day};
}

/**
 * TypeScript port of Java class `ṢalāhTime` (SalahTime).
 * Mirrors methods and behavior, built atop PrayerTime + Time utilities.
 */
export class SalahTime extends PrayerTime {
    /**
     * @author Helal Anwar
     * @see Prayers
     * @see ṢalāhTime
     */
    constructor(latitude: number, longitude: number, timeZones: TimeZones, institution: Institution) {
        super(latitude, longitude, timeZones, institution);
    }

    public FajirTime(): Date {
        return Time.formatTime(this.getFajirTime());
    }

    public DuhurTime(): Date {
        return Time.formatTime(this.getDuhurTime());
    }

    public AsrTime(): Date {
        return Time.formatTime(this.getAsrTime());
    }

    public IshaTime(): Date {
        // Special case: Umm al-Qura (Makkah) in Ramadan => Isha = Maghrib + 2h
        if (
            this.getInstitution() === Institution.Umm_Al_Qura_University_Mecca &&
            this.getIslamicMonth() === IslamicMonths.Ramadan
        ) {
            return Time.formatTime(this.getMaghribTime() + 120 / 60);
        }
        return Time.formatTime(this.getIshaTime());
    }

    public MaghribTime(): Date {
        return Time.formatTime(this.getMaghribTime());
    }

    public JummahTime(): Date {
        // Duhur + 1h 0m
        return Time.add(this.DuhurTime(), 1, 0);
    }

    public TahajjudTime(): Date {
        // Half of the night between Maghrib and Fajr, starting from Maghrib
        const diff = Time.TimeDifference(this.MaghribTime(), this.FajirTime()); // [h, m], may be negative
        // Use absolute span of the night
        const nightHours = Math.abs(diff[0]);
        const nightMinutes = Math.abs(diff[1]);

        // Half of night in hours/minutes
        const halfHoursFloat = nightHours / 2;
        const fractionalMinutes = (halfHoursFloat - Math.floor(halfHoursFloat)) * 60;
        const m = Math.abs(nightMinutes + Math.floor(fractionalMinutes));
        const h = Math.abs(Math.floor(nightHours / 2));

        return Time.add(this.MaghribTime(), h, m);
    }

    public allFivePrayers(): Map<Prayers, Date> {
        const out = new Map<Prayers, Date>();
        const date = this.getDate();

        // Friday logic: include Jumuah next to Duhur
        const isFriday = date.getDay() === 5; // 0=Sun..6=Sat

        out.set(Prayers.Fajir, this.FajirTime());
        out.set(Prayers.Duhur, this.DuhurTime());
        if (isFriday) {
            out.set(Prayers.Jumuah, this.JummahTime());
        }
        out.set(Prayers.Asr, this.AsrTime());
        out.set(Prayers.Maghrib, this.MaghribTime());
        out.set(Prayers.Isha, this.IshaTime());
        out.set(Prayers.Tahajjud, this.TahajjudTime());

        return out;
    }

    public allFivePrayers_In12HourFormat(): Map<Prayers, string> {
        const out = new Map<Prayers, string>();
        const date = this.getDate();
        const isFriday = date.getDay() === 4;

        out.set(Prayers.Fajir, format12(this.FajirTime()));
        out.set(Prayers.Duhur, format12(this.DuhurTime()));
        if (isFriday) {
            out.set(Prayers.Jumuah, format12(this.JummahTime()));
        }
        out.set(Prayers.Asr, format12(this.AsrTime()));
        out.set(Prayers.Maghrib, format12(this.MaghribTime()));
        out.set(Prayers.Isha, format12(this.IshaTime()));
        out.set(Prayers.Tahajjud, format12(this.TahajjudTime()));

        return out;
    }

    public allFivePrayersHours(): Map<Prayers, number> {
        // Mirrors Java TreeMap<Prayers, Double>
        return new Map<Prayers, number>([
            [Prayers.Fajir, this.getFajirTime()],
            [Prayers.Duhur, this.getDuhurTime()],
            [Prayers.Asr, this.getAsrTime()],
            [Prayers.Maghrib, this.getMaghribTime()],
            [Prayers.Isha, this.getIshaTime()],
        ]);
    }

    /**
     * From (inclusive) to (exclusive) — mirrors Java's loop condition.
     */
    public getPrayerFrom(
        from: Date,
        till: Date
    ): Map<string, Map<Prayers, Date>> {
        const out = new Map<string, Map<Prayers, Date>>();
        let d = new Date(from);
        while (isoDateOnly(d) !== isoDateOnly(till)) {
            this.setDate(d);
            out.set(isoDateOnly(d), this.allFivePrayers());
            d = todayAt(d.getFullYear(), 0); // dummy to clone date
            d = new Date(d.getTime());
            d.setFullYear(from.getFullYear()); // keep same year semantics
            d = new Date(new Date(isoDateOnly(d)).getTime() + 86400000); // plus 1 day
            // Simpler:
            d = new Date(new Date(isoDateOnly(d) + 'T00:00:00').getTime()); // midnight
        }
        return out;
    }

    /**
     * From (inclusive) to (exclusive) — 12-hour strings.
     */
    public getPrayerFrom_In12HourFormat(
        from: Date,
        till: Date
    ): Map<string, Map<Prayers, string>> {
        const out = new Map<string, Map<Prayers, string>>();
        let d = new Date(from);
        while (isoDateOnly(d) !== isoDateOnly(till)) {
            this.setDate(d);
            out.set(isoDateOnly(d), this.allFivePrayers_In12HourFormat());
            d = new Date(new Date(isoDateOnly(d) + 'T00:00:00').getTime() + 86400000);
        }
        return out;
    }

    /**
     * From (inclusive) to (exclusive) — hours as numbers (double).
     */
    public getPrayerFromInHours(
        from: Date,
        till: Date
    ): Map<string, Map<Prayers, number>> {
        const out = new Map<string, Map<Prayers, number>>();
        let d = new Date(from);
        // Java's while (!from.plusDays(1).equals(till)) — equivalent to exclude 'till'
        while (isoDateOnly(new Date(new Date(isoDateOnly(d) + 'T00:00:00').getTime() + 86400000)) !== isoDateOnly(till)) {
            this.setDate(d);
            out.set(isoDateOnly(d), this.allFivePrayersHours());
            d = new Date(new Date(isoDateOnly(d) + 'T00:00:00').getTime() + 86400000);
        }
        return out;
    }

    // Overloads:
    public getPrayerTimeDifference(prayer1: Prayers, prayer2: Prayers): HM;
    public getPrayerTimeDifference(prayer: Prayers, localTime: Date): HM;
    public getPrayerTimeDifference(a: Prayers, b: Prayers | Date): HM {
        if (b instanceof Date) {
            // Special PM handling when comparing to Fajir/Tahajjud as in Java code
            const localTime = b;
            const isPM = localTime.getHours() >= 12;
            if ((a === Prayers.Fajir || a === Prayers.Tahajjud) && isPM) {
                // Split across midnight: diff(localTime -> 23:59) + diff(00:00 -> target)
                const diff1 = Time.TimeDifference(localTime, todayAt(23, 59));
                const diff2 = Time.TimeDifference(todayAt(0, 0), this.getT(a));
                const totalMinutes = diff1[1] + diff2[1];
                const totalHours = diff1[0] + diff2[0];
                return [totalHours + Math.floor(totalMinutes / 60), (totalMinutes % 60) + 1] as HM;
            }
            const diff = Time.TimeDifference(this.getT(a), localTime);
            return [Math.abs(diff[0]), Math.abs(diff[1])] as HM;
        } else {
            const diff = Time.TimeDifference(this.getT(a), this.getT(b));
            return [Math.abs(diff[0]), Math.abs(diff[1])] as HM;
        }
    }

    public getIslamicWeekDays(): string | undefined {
        // Java mapped DayOfWeek.getValue() (Mon=1..Sun=7). JS getDay() => Sun=0..Sat=6.
        // Build a 1..7 mapping and read using (Mon=1..Sun=7).
        const weekdayMon1 = ((this.getDate().getDay() + 6) % 7) + 1; // Mon=1..Sun=7
        // IslamicWeek enum is assumed to hold display strings in order (1..7)
        // Example expectation:
        // export enum IslamicWeek { Al_ithnayn = 'Al-Ithnayn (Mon)', ... }
        // If it's an array in your code, adapt accordingly.
        const names = Object.values(IslamicWeek) as string[];
        // Ensure within bounds:
        return names[weekdayMon1 - 1];
    }

    public getIslamicMonth(): string | undefined {
        const {month} = islamicYMDFromDate(this.getDate());
        // Map 1..12 -> names from IslamicMonths enum (string enum expected)
        const months = Object.values(IslamicMonths) as string[];
        return months[month - 1];
    }

    private getT(p: Prayers): Date {
        switch (p) {
            case Prayers.Fajir:
                return this.FajirTime();
            case Prayers.Duhur:
                return this.DuhurTime();
            case Prayers.Asr:
                return this.AsrTime();
            case Prayers.Jumuah:
                return this.JummahTime();
            case Prayers.Tahajjud:
                return this.TahajjudTime();
            case Prayers.Maghrib:
                return this.MaghribTime();
            case Prayers.Isha:
                return this.IshaTime();
            default:
                throw new Error('Invalid prayer');
        }
    }

    public getCurrentPrayer(): Prayers | null {
        // Use local current time truncated to minutes
        const now = new Date();
        now.setSeconds(0, 0);

        const fajr = this.FajirTime();
        const dhuhr = this.DuhurTime();
        const asr = this.AsrTime();
        const maghrib = this.MaghribTime();
        const isha = this.IshaTime();
        const tahajjud = this.TahajjudTime();

        const d = this.getDate();
        const isFriday = d.getDay() === 4;

        const n = minutesOfDay(now);
        const f = minutesOfDay(fajr);
        const du = minutesOfDay(dhuhr);
        const a = minutesOfDay(asr);
        const m = minutesOfDay(maghrib);
        const i = minutesOfDay(isha);
        const t = minutesOfDay(tahajjud);

        if (n < du && n >= f) return Prayers.Fajir;

        if (n < a && n >= du) {
            if (isFriday) {
                if (n < minutesOfDay(this.JummahTime()) && n >= du) return Prayers.Jumuah;
                return Prayers.Duhur;
            }
            return Prayers.Duhur;
        }

        if (n < m && n >= a) return Prayers.Asr;
        if (n < i && n >= m) return Prayers.Maghrib;
        if (n < t && n >= i) return Prayers.Isha;

        // Cross-midnight handling similar to Java
        if (i > t) {
            // Isha after Tahajjud => Isha spans over midnight
            if (n <= minutesOfDay(todayAt(23, 59))) return Prayers.Isha;
            if (n === minutesOfDay(todayAt(0, 0))) return Prayers.Isha;
            if (n > minutesOfDay(todayAt(0, 0)) && n <= t) return Prayers.Isha;
        }
        if (i < t) {
            if (n <= minutesOfDay(todayAt(23, 59)) && n >= t) return Prayers.Tahajjud;
            if (n < f && n >= minutesOfDay(todayAt(0, 0))) return Prayers.Tahajjud;
        }
        if (n < f && n >= t) return Prayers.Tahajjud;

        return null;
    }

    public getNextPrayer(): Prayers | null {
        const now = new Date();
        now.setSeconds(0, 0);

        const fajr = this.FajirTime();
        const dhuhr = this.DuhurTime();
        const asr = this.AsrTime();
        const maghrib = this.MaghribTime();
        const isha = this.IshaTime();
        const tahajjud = this.TahajjudTime();
        const jumuah = this.JummahTime();

        const d = this.getDate();
        const isFriday = d.getDay() === 4;

        const n = minutesOfDay(now);
        const f = minutesOfDay(fajr);
        const du = minutesOfDay(dhuhr);
        const a = minutesOfDay(asr);
        const m = minutesOfDay(maghrib);
        const i = minutesOfDay(isha);
        const t = minutesOfDay(tahajjud);
        const j = minutesOfDay(jumuah);

        if (n < du && n >= f) return Prayers.Duhur;

        if (n < a && n >= du) {
            if (isFriday) {
                if (n < j && n >= du) return Prayers.Jumuah;
                return Prayers.Asr;
            }
            return Prayers.Asr;
        }

        if (n < m && n >= a) return Prayers.Maghrib;
        if (n < i && n >= m) return Prayers.Isha;
        if (n < t && n >= i) return Prayers.Tahajjud;

        if (i > t) {
            // Overnight span to Tahajjud
            const isPM = now.getHours() >= 12;
            if (n <= minutesOfDay(todayAt(23, 59)) && isPM) return Prayers.Tahajjud;
            if (n === minutesOfDay(todayAt(0, 0))) return Prayers.Tahajjud;
            if (n > minutesOfDay(todayAt(0, 0)) && n <= t) return Prayers.Tahajjud;
        }
        if (i < t) {
            if (n <= minutesOfDay(todayAt(23, 59)) && n >= t) return Prayers.Fajir;
            if (n < f && n >= minutesOfDay(todayAt(0, 0))) return Prayers.Fajir;
        }
        if (n < f && n >= t) return Prayers.Fajir;

        return null;
    }

    /**
     * Islamic date "now", rolling over after Maghrib (as in Java).
     * Returns a string "YYYY-MM-DD (Islamic)" using Intl islamic calendar.
     */
    public getIslamicDateNow(): string {
        const d = new Date(this.getDate());
        const maghribHour = Math.floor(this.getMaghribTime()); // same logic as Java
        const roll = new Date(d);
        const nowH = new Date().getHours();
        if (nowH > maghribHour) {
            roll.setDate(roll.getDate() + 1);
        }
        const {year, month, day} = islamicYMDFromDate(roll);
        return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }

    /**
     * Islamic date for the selected Gregorian date (no Maghrib roll).
     */
    public getIslamicDate(): string {
        const {year, month, day} = islamicYMDFromDate(this.getDate());
        return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }

    public getIslamicYear(): string {
        // Java: substring from HijrahDate.toString(); here directly from Intl parts
        const {year, month, day} = islamicYMDFromDate(this.getDate());
        return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }

    public getIslamicMonthValue(): number {
        const {month} = islamicYMDFromDate(this.getDate());
        return month; // 1..12
    }
}