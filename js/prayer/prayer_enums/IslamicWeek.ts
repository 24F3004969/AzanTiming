export class IslamicWeek {
    private constructor(public readonly dayName: string) {}

    static readonly Al_Ithnayn   = new IslamicWeek("Al Ithnayn");
    static readonly Ath_Thulatha = new IslamicWeek("Ath Thulatha");
    static readonly Al_Arbia     = new IslamicWeek("Al Arbia");
    static readonly Al_Khamis    = new IslamicWeek("Al Khamis");
    static readonly Al_Jummah    = new IslamicWeek("Al Jumu'ah");
    static readonly As_Sabt      = new IslamicWeek("As Sabt");
    static readonly Al_Ahad      = new IslamicWeek("Al Ahad");
}