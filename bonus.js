// Spell cast bonus, computed from its components.
// Formulas from the Wurm Unlimited server code: Player.calculateZoneBonus, Spell.run, FaithZone.getStrengthForTile.
(function (root) {
    'use strict';

    function num(v) {
        return typeof v === 'number' && isFinite(v) ? v : 0;
    }

    // Neck, base of nose and internal head wounds lower Channeling: Wound.addModifier, -severity / 50000.
    // The game shows a wound as a percentage of 65535. Returns the effective skill multiplier.
    root.woundFactor = function (percent) {
        return Math.max(0, 1 - Math.max(0, num(percent)) / 100 * 65535 / 50000);
    };

    root.castBonus = function (p) {
        if (p.manual) {
            var m = num(p.bonus);
            return { manual: true, total: m, capped: Math.min(70, m) };
        }
        var faith = num(p.faith), item = p.target !== 'other';

        // Domain: only the strongest one on the tile you stand on counts.
        var strength = 0, domain = 0, ruler = p.domain;
        if (ruler === 'own') {
            strength = Math.trunc(num(p.altar_ql) / (p.other_level ? 2 : 1) - Math.abs(num(p.altar_dist)));
            if (strength <= 0) {
                strength = 0;
                ruler = 'none';
            }
        }
        if (ruler === 'own') {
            domain = 5 + (faith > 30 ? 10 : 0) + (faith > 90 ? faith - 90 : 0) + strength / 2;
        } else if (ruler === 'none' && faith >= 90) {
            domain = 5 + faith - 90;
        }

        var align = Math.abs(num(p.alignment)) - 49;
        var deed = item ? Math.max(0, Math.min(30, num(p.deed))) : 0;
        var personal = align + deed;
        // Armour multiplies only a positive result.
        var armour = personal > 0 ? 1 + num(p.armour) : 1;
        var rune = item ? 1 + num(p.rune) : 1;
        var total = (domain + personal * armour) * rune;
        return {
            manual: false, strength: strength, domain: domain, align: align, deed: deed,
            armour: armour, rune: rune, personal: personal * armour,
            total: total, capped: Math.min(70, total)
        };
    };
})(typeof window !== 'undefined' ? window : this);
