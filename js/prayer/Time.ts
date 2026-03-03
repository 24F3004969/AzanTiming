export class Time {
     /**
     * @author Helal Anwar
     * @see Prayers
     * @see ṢalāhTime
     */
     static formatTime(time: number): Date {
        const normalizedHours = ((time % 24) + 24) % 24;
        const totalMinutes = Math.round(normalizedHours * 60);
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
         const d = new Date();
         d.setHours(hours, minutes, 0, 0);
         return d;
     }
    static TimeDifference(time1: Date, time2: Date): [number, number] {
        // Compute raw difference in milliseconds
        const differenceInTime = time2.getTime() - time1.getTime();

        // Convert to minutes/hours, preserving sign
        const totalMinutes = Math.trunc(differenceInTime / 60000);
        const totalHours = Math.trunc(differenceInTime / 3600000);
        const differenceInMinutes = totalMinutes % 60;
        const differenceInHours = totalHours % 24;

        return [differenceInHours, differenceInMinutes];
    }

    static add(timing: Date, hours: number, minutes: number): Date {
        const d = new Date(timing.getTime()); // clone to avoid mutation
        d.setHours(d.getHours() + hours);
        d.setMinutes(d.getMinutes() + minutes);
        return d;
    }

}