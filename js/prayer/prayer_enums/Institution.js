export class Institution {
    constructor(fajrAngle, ishaAngle, institutionName) {
        this.fajrAngle = fajrAngle;
        this.ishaAngle = ishaAngle;
        this.institutionName = institutionName;
    }
    /** Optional utilities similar to Java enum features */
    static values() {
        return [
            Institution.Egyptia_General_Authority_of_Survey,
            Institution.Institute_of_Geophysics_University_of_Tehran,
            Institution.Islamic_Society_of_Northern_America,
            Institution.Muslim_World_League,
            Institution.Shia_Ithna_Asharia_Leva_Research_Institute_Qum,
            Institution.Umm_Al_Qura_University_Mecca,
            Institution.University_of_Islamic_Science_Karachi,
        ];
    }
}
Institution.Egyptia_General_Authority_of_Survey = new Institution(-19.5, -17.5, "Egyptian General Authority of Survey");
Institution.Institute_of_Geophysics_University_of_Tehran = new Institution(-17.5, -14, "Institute of Geophysics, University of Tehran");
Institution.Islamic_Society_of_Northern_America = new Institution(-15, -15, "Islamic Society of North America (ISNA)");
Institution.Muslim_World_League = new Institution(-18, -17, "Muslim World League");
Institution.Shia_Ithna_Asharia_Leva_Research_Institute_Qum = new Institution(-16, -14, "Shia Ithna Ashari, Leva Research Institute, Qum");
Institution.Umm_Al_Qura_University_Mecca = new Institution(-18.5, 0.0, "Umm al-Qura University, Makkah");
Institution.University_of_Islamic_Science_Karachi = new Institution(-18, -18, "University of Islamic Sciences, Karachi");
//# sourceMappingURL=Institution.js.map