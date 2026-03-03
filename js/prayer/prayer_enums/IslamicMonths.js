// prayer/prayer_enums/IslamicMonths.ts
/**
 * Matches Java enum `IslamicMonths` with monthName property.
 * In TS, we store names in an enum and also create a map to access monthName.
 */
export var IslamicMonths;
(function (IslamicMonths) {
    IslamicMonths["Al_Muharram"] = "Al_Muharram";
    IslamicMonths["Safar"] = "Safar";
    IslamicMonths["Rabi_Al_Awwal"] = "Rabi_Al_Awwal";
    IslamicMonths["Rabi_Ath_Thani"] = "Rabi_Ath_Thani";
    IslamicMonths["Jumada_Al_Ula"] = "Jumada_Al_Ula";
    IslamicMonths["Jumada_Ath_Thaniyah"] = "Jumada_Ath_Thaniyah";
    IslamicMonths["Rajab"] = "Rajab";
    IslamicMonths["Shaban"] = "Shaban";
    IslamicMonths["Ramadan"] = "Ramadan";
    IslamicMonths["Shawwal"] = "Shawwal";
    IslamicMonths["Du_Al_QA_Dah"] = "Du_Al_QA_Dah";
    IslamicMonths["Du_al_Hijjah"] = "Du_al_Hijjah";
})(IslamicMonths || (IslamicMonths = {}));
// store month display names, equivalent to Java's `monthName`
export const IslamicMonthNames = {
    [IslamicMonths.Al_Muharram]: 'Muharram',
    [IslamicMonths.Safar]: 'Safar',
    [IslamicMonths.Rabi_Al_Awwal]: "Rabi' al-awwal",
    [IslamicMonths.Rabi_Ath_Thani]: "Rabi' al-thani",
    [IslamicMonths.Jumada_Al_Ula]: 'Jumada al-awwal',
    [IslamicMonths.Jumada_Ath_Thaniyah]: 'Jumada al-thani',
    [IslamicMonths.Rajab]: 'Rajab',
    [IslamicMonths.Shaban]: "Sha'aban",
    [IslamicMonths.Ramadan]: 'Ramadan',
    [IslamicMonths.Shawwal]: 'Shawwal',
    [IslamicMonths.Du_Al_QA_Dah]: "Dhu al-Qi'dah",
    [IslamicMonths.Du_al_Hijjah]: 'Dhu al-Hijjah',
};
// utility that mimics Java's getMonthName()
export function getMonthName(m) {
    return IslamicMonthNames[m];
}
//# sourceMappingURL=IslamicMonths.js.map