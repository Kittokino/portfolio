// A small catalogue of the brightest named stars, and the stick figures of their constellations, for the Geminids sky.
//
// Checked on 20 Nov 2026 against the Yale Bright Star Catalogue, 5th revised edition, preliminary version (Hoffleit and Warren, 1991; 9,110 objects;
// a copy from the Harvard-Smithsonian Center for Astrophysics, tdc-www.harvard.edu/catalogs/bsc5.dat.gz). The names were
// written from memory; every position (J2000: right ascension in hours, declination in degrees), every brightness
// (visual magnitude) and every colour (from the spectral type) below was then taken from that catalogue, and each star's
// constellation was confirmed. 148 of 153 entries matched at once; four are double stars for which we keep the combined
// brightness that the eye sees (Castor, Porrima, Algieba, Mesarthim); one position (Taygeta) was corrected.
// The stick figures: every line joins two stars in this list and none is implausibly long (checked by a script), but WHICH
// stars are joined is the common convention, not an official set, and has not been checked against a sky atlas.
// Positions are J2000 and are not corrected for the stars' slow motion across the sky (proper motion), which is too small
// to see here.
//
// Colours: b blue-white, w white, y yellow-white, o orange, r red.

export interface CatStar {
	name: string;
	con: string; // a key of CONSTELLATIONS
	ra: number; // hours
	dec: number; // degrees
	mag: number;
	tint: 'b' | 'w' | 'y' | 'o' | 'r';
}

export const CONSTELLATIONS: Record<string, { name: string; lines: [string, string][] }> = {
	Ori: { name: 'Orion', lines: [['Meissa', 'Betelgeuse'], ['Meissa', 'Bellatrix'], ['Betelgeuse', 'Alnitak'], ['Bellatrix', 'Mintaka'], ['Mintaka', 'Alnilam'], ['Alnilam', 'Alnitak'], ['Alnitak', 'Saiph'], ['Mintaka', 'Rigel']] },
	CMa: { name: 'Canis Major', lines: [['Mirzam', 'Sirius'], ['Sirius', 'Wezen'], ['Wezen', 'Adhara'], ['Wezen', 'Aludra'], ['Sirius', 'Adhara'], ['Adhara', 'Furud']] },
	CMi: { name: 'Canis Minor', lines: [['Procyon', 'Gomeisa']] },
	Gem: { name: 'Gemini, the Twins', lines: [['Castor', 'Mebsuta'], ['Mebsuta', 'Propus'], ['Propus', 'Tejat'], ['Pollux', 'Wasat'], ['Wasat', 'Mekbuda'], ['Mekbuda', 'Alhena'], ['Castor', 'Pollux'], ['Mebsuta', 'Wasat']] },
	Tau: { name: 'Taurus, the Bull', lines: [['Lambda Tauri', 'Hyadum I'], ['Hyadum I', 'Theta Tauri'], ['Theta Tauri', 'Aldebaran'], ['Aldebaran', 'Tianguan'], ['Theta Tauri', 'Ain'], ['Ain', 'Elnath']] },
	Pleiades: { name: 'The Pleiades (in Taurus)', lines: [] },
	Aur: { name: 'Auriga, the Charioteer', lines: [['Capella', 'Menkalinan'], ['Menkalinan', 'Theta Aurigae'], ['Theta Aurigae', 'Elnath'], ['Elnath', 'Hassaleh'], ['Hassaleh', 'Capella']] },
	UMa: { name: 'Ursa Major, the Great Bear (with the Big Dipper)', lines: [['Dubhe', 'Merak'], ['Merak', 'Phecda'], ['Phecda', 'Megrez'], ['Megrez', 'Dubhe'], ['Megrez', 'Alioth'], ['Alioth', 'Mizar'], ['Mizar', 'Alkaid']] },
	UMi: { name: 'Ursa Minor, the Little Bear', lines: [['Polaris', 'Yildun'], ['Yildun', 'Epsilon Ursae Minoris'], ['Epsilon Ursae Minoris', 'Zeta Ursae Minoris'], ['Zeta Ursae Minoris', 'Eta Ursae Minoris'], ['Eta Ursae Minoris', 'Pherkad'], ['Pherkad', 'Kochab'], ['Kochab', 'Zeta Ursae Minoris']] },
	Cas: { name: 'Cassiopeia', lines: [['Caph', 'Schedar'], ['Schedar', 'Gamma Cassiopeiae'], ['Gamma Cassiopeiae', 'Ruchbah'], ['Ruchbah', 'Segin']] },
	Cyg: { name: 'Cygnus, the Swan', lines: [['Deneb', 'Sadr'], ['Sadr', 'Albireo'], ['Delta Cygni', 'Sadr'], ['Sadr', 'Gienah']] },
	Lyr: { name: 'Lyra, the Lyre', lines: [['Vega', 'Zeta Lyrae'], ['Zeta Lyrae', 'Delta Lyrae'], ['Delta Lyrae', 'Sulafat'], ['Sulafat', 'Sheliak'], ['Sheliak', 'Zeta Lyrae']] },
	Aql: { name: 'Aquila, the Eagle', lines: [['Tarazed', 'Altair'], ['Altair', 'Alshain']] },
	Boo: { name: 'Boötes, the Herdsman', lines: [['Arcturus', 'Izar'], ['Izar', 'Princeps'], ['Princeps', 'Nekkar'], ['Nekkar', 'Seginus'], ['Seginus', 'Rho Boötis'], ['Rho Boötis', 'Arcturus'], ['Rho Boötis', 'Izar'], ['Arcturus', 'Muphrid']] },
	Vir: { name: 'Virgo, the Maiden', lines: [['Vindemiatrix', 'Minelauva'], ['Minelauva', 'Porrima'], ['Porrima', 'Heze'], ['Heze', 'Spica']] },
	Sco: { name: 'Scorpius, the Scorpion', lines: [['Graffias', 'Dschubba'], ['Dschubba', 'Antares'], ['Antares', 'Larawag'], ['Larawag', 'Mu Scorpii'], ['Mu Scorpii', 'Sargas'], ['Sargas', 'Lesath'], ['Lesath', 'Shaula']] },
	Sgr: { name: 'Sagittarius, the Archer (the Teapot)', lines: [['Kaus Australis', 'Kaus Media'], ['Kaus Media', 'Kaus Borealis'], ['Kaus Borealis', 'Phi Sagittarii'], ['Phi Sagittarii', 'Ascella'], ['Ascella', 'Kaus Australis'], ['Phi Sagittarii', 'Nunki'], ['Nunki', 'Ascella']] },
	Peg: { name: 'Pegasus, the Winged Horse', lines: [['Markab', 'Scheat'], ['Scheat', 'Alpheratz'], ['Alpheratz', 'Algenib'], ['Algenib', 'Markab'], ['Markab', 'Enif']] },
	And: { name: 'Andromeda', lines: [['Alpheratz', 'Delta Andromedae'], ['Delta Andromedae', 'Mirach'], ['Mirach', 'Almach']] },
	Per: { name: 'Perseus', lines: [['Gamma Persei', 'Mirfak'], ['Mirfak', 'Delta Persei'], ['Delta Persei', 'Epsilon Persei'], ['Epsilon Persei', 'Zeta Persei'], ['Mirfak', 'Algol']] },
	Ari: { name: 'Aries, the Ram', lines: [['Hamal', 'Sheratan'], ['Sheratan', 'Mesarthim']] },
	Cet: { name: 'Cetus, the Whale', lines: [] },
	Lep: { name: 'Lepus, the Hare', lines: [['Arneb', 'Nihal']] },
	Hya: { name: 'Hydra, the Water Snake', lines: [] },
	Leo: { name: 'Leo, the Lion', lines: [['Eta Leonis', 'Regulus'], ['Eta Leonis', 'Algieba'], ['Algieba', 'Adhafera'], ['Adhafera', 'Rasalas'], ['Rasalas', 'Algenubi'], ['Algieba', 'Zosma'], ['Zosma', 'Denebola']] },
	CrB: { name: 'Corona Borealis, the Northern Crown', lines: [['Theta Coronae Borealis', 'Nusakan'], ['Nusakan', 'Alphecca'], ['Alphecca', 'Gamma Coronae Borealis'], ['Gamma Coronae Borealis', 'Delta Coronae Borealis']] },
	Her: { name: 'Hercules', lines: [['Zeta Herculis', 'Eta Herculis'], ['Eta Herculis', 'Pi Herculis'], ['Pi Herculis', 'Epsilon Herculis'], ['Epsilon Herculis', 'Zeta Herculis'], ['Zeta Herculis', 'Kornephoros']] },
	Oph: { name: 'Ophiuchus, the Serpent Bearer', lines: [] },
	Dra: { name: 'Draco, the Dragon', lines: [['Eltanin', 'Rastaban']] },
	Cep: { name: 'Cepheus', lines: [['Alderamin', 'Alfirk'], ['Alfirk', 'Errai']] },
	PsA: { name: 'Piscis Austrinus, the Southern Fish', lines: [] },
	Cap: { name: 'Capricornus, the Sea Goat', lines: [] },
	Del: { name: 'Delphinus, the Dolphin', lines: [['Sualocin', 'Rotanev']] },
	Car: { name: 'Carina, the Keel', lines: [] },
};

const s = (name: string, con: string, ra: number, dec: number, mag: number, tint: CatStar['tint']): CatStar => ({ name, con, ra, dec, mag, tint });

export const CATALOGUE: CatStar[] = [
	// Orion
	s('Betelgeuse', 'Ori', 5.920, 7.407, 0.50, 'r'), s('Rigel', 'Ori', 5.242, -8.202, 0.12, 'b'), s('Bellatrix', 'Ori', 5.419, 6.350, 1.64, 'b'),
	s('Mintaka', 'Ori', 5.533, -0.299, 2.23, 'b'), s('Alnilam', 'Ori', 5.604, -1.202, 1.70, 'b'), s('Alnitak', 'Ori', 5.679, -1.943, 2.05, 'b'),
	s('Saiph', 'Ori', 5.796, -9.670, 2.06, 'b'), s('Meissa', 'Ori', 5.586, 9.934, 3.54, 'b'),
	// the dogs, the twins
	s('Sirius', 'CMa', 6.752, -16.716, -1.46, 'w'), s('Mirzam', 'CMa', 6.378, -17.956, 1.98, 'b'), s('Wezen', 'CMa', 7.140, -26.393, 1.84, 'y'),
	s('Adhara', 'CMa', 6.977, -28.972, 1.50, 'b'), s('Aludra', 'CMa', 7.402, -29.303, 2.45, 'b'), s('Furud', 'CMa', 6.339, -30.063, 3.02, 'b'),
	s('Procyon', 'CMi', 7.655, 5.225, 0.38, 'y'), s('Gomeisa', 'CMi', 7.453, 8.289, 2.90, 'b'),
	s('Pollux', 'Gem', 7.755, 28.026, 1.14, 'o'), s('Castor', 'Gem', 7.577, 31.888, 1.58, 'w'), s('Alhena', 'Gem', 6.629, 16.399, 1.93, 'w'),
	s('Mebsuta', 'Gem', 6.732, 25.131, 2.98, 'y'), s('Tejat', 'Gem', 6.383, 22.514, 2.88, 'r'), s('Propus', 'Gem', 6.248, 22.507, 3.28, 'r'),
	s('Wasat', 'Gem', 7.335, 21.982, 3.53, 'y'), s('Mekbuda', 'Gem', 7.068, 20.570, 3.79, 'y'),
	// Taurus, the Pleiades, Auriga
	s('Aldebaran', 'Tau', 4.599, 16.509, 0.85, 'o'), s('Elnath', 'Tau', 5.438, 28.608, 1.65, 'b'), s('Tianguan', 'Tau', 5.627, 21.142, 3.00, 'b'),
	s('Ain', 'Tau', 4.477, 19.180, 3.53, 'y'), s('Hyadum I', 'Tau', 4.330, 15.628, 3.65, 'o'), s('Theta Tauri', 'Tau', 4.478, 15.871, 3.40, 'w'),
	s('Lambda Tauri', 'Tau', 4.011, 12.490, 3.47, 'b'),
	s('Alcyone', 'Pleiades', 3.791, 24.105, 2.87, 'b'), s('Electra', 'Pleiades', 3.748, 24.113, 3.70, 'b'), s('Maia', 'Pleiades', 3.764, 24.368, 3.87, 'b'),
	s('Merope', 'Pleiades', 3.772, 23.948, 4.18, 'b'), s('Taygeta', 'Pleiades', 3.753, 24.467, 4.30, 'b'), s('Atlas', 'Pleiades', 3.819, 24.053, 3.63, 'b'),
	s('Pleione', 'Pleiades', 3.820, 24.137, 5.09, 'b'),
	s('Capella', 'Aur', 5.278, 45.998, 0.08, 'y'), s('Menkalinan', 'Aur', 5.992, 44.947, 1.90, 'w'), s('Theta Aurigae', 'Aur', 5.995, 37.213, 2.62, 'w'),
	s('Hassaleh', 'Aur', 4.950, 33.166, 2.69, 'o'),
	// the north
	s('Dubhe', 'UMa', 11.062, 61.751, 1.79, 'o'), s('Merak', 'UMa', 11.031, 56.383, 2.37, 'w'), s('Phecda', 'UMa', 11.897, 53.695, 2.44, 'w'),
	s('Megrez', 'UMa', 12.257, 57.032, 3.31, 'w'), s('Alioth', 'UMa', 12.900, 55.960, 1.77, 'w'), s('Mizar', 'UMa', 13.399, 54.925, 2.27, 'w'),
	s('Alkaid', 'UMa', 13.792, 49.313, 1.86, 'b'),
	s('Polaris', 'UMi', 2.530, 89.264, 2.02, 'y'), s('Kochab', 'UMi', 14.845, 74.156, 2.08, 'o'), s('Pherkad', 'UMi', 15.345, 71.834, 3.05, 'w'),
	s('Yildun', 'UMi', 17.537, 86.586, 4.36, 'w'), s('Epsilon Ursae Minoris', 'UMi', 16.766, 82.037, 4.23, 'y'),
	s('Zeta Ursae Minoris', 'UMi', 15.734, 77.794, 4.32, 'w'), s('Eta Ursae Minoris', 'UMi', 16.292, 75.755, 4.95, 'y'),
	s('Schedar', 'Cas', 0.675, 56.537, 2.23, 'o'), s('Caph', 'Cas', 0.153, 59.150, 2.27, 'y'), s('Gamma Cassiopeiae', 'Cas', 0.945, 60.717, 2.47, 'b'),
	s('Ruchbah', 'Cas', 1.430, 60.235, 2.68, 'w'), s('Segin', 'Cas', 1.907, 63.670, 3.38, 'b'),
	s('Alderamin', 'Cep', 21.310, 62.586, 2.44, 'w'), s('Alfirk', 'Cep', 21.478, 70.561, 3.23, 'b'), s('Errai', 'Cep', 23.656, 77.632, 3.21, 'o'),
	s('Eltanin', 'Dra', 17.943, 51.489, 2.23, 'o'), s('Rastaban', 'Dra', 17.507, 52.301, 2.79, 'y'),
	// the summer triangle and neighbours
	s('Deneb', 'Cyg', 20.691, 45.280, 1.25, 'w'), s('Sadr', 'Cyg', 20.370, 40.257, 2.20, 'y'), s('Gienah', 'Cyg', 20.770, 33.970, 2.46, 'o'),
	s('Albireo', 'Cyg', 19.512, 27.960, 3.08, 'o'), s('Delta Cygni', 'Cyg', 19.750, 45.131, 2.87, 'b'),
	s('Vega', 'Lyr', 18.616, 38.784, 0.03, 'w'), s('Sheliak', 'Lyr', 18.835, 33.363, 3.45, 'b'), s('Sulafat', 'Lyr', 18.982, 32.689, 3.24, 'b'),
	s('Delta Lyrae', 'Lyr', 18.908, 36.899, 4.30, 'r'), s('Zeta Lyrae', 'Lyr', 18.746, 37.605, 4.36, 'w'),
	s('Altair', 'Aql', 19.846, 8.868, 0.77, 'w'), s('Tarazed', 'Aql', 19.771, 10.613, 2.72, 'o'), s('Alshain', 'Aql', 19.922, 6.407, 3.71, 'y'),
	s('Sualocin', 'Del', 20.661, 15.912, 3.77, 'b'), s('Rotanev', 'Del', 20.626, 14.595, 3.63, 'y'),
	// spring and summer
	s('Arcturus', 'Boo', 14.261, 19.183, -0.04, 'o'), s('Izar', 'Boo', 14.750, 27.074, 2.70, 'o'), s('Seginus', 'Boo', 14.535, 38.308, 3.03, 'w'),
	s('Nekkar', 'Boo', 15.032, 40.391, 3.50, 'y'), s('Princeps', 'Boo', 15.258, 33.315, 3.47, 'y'), s('Muphrid', 'Boo', 13.911, 18.398, 2.68, 'y'),
	s('Rho Boötis', 'Boo', 14.530, 30.371, 3.58, 'o'),
	s('Spica', 'Vir', 13.420, -11.161, 0.98, 'b'), s('Porrima', 'Vir', 12.694, -1.449, 2.74, 'y'), s('Vindemiatrix', 'Vir', 13.036, 10.959, 2.83, 'y'),
	s('Heze', 'Vir', 13.578, -0.596, 3.37, 'w'), s('Minelauva', 'Vir', 12.927, 3.397, 3.38, 'r'),
	s('Regulus', 'Leo', 10.140, 11.967, 1.35, 'b'), s('Denebola', 'Leo', 11.818, 14.572, 2.14, 'w'), s('Algieba', 'Leo', 10.333, 19.842, 2.28, 'o'),
	s('Zosma', 'Leo', 11.235, 20.524, 2.56, 'w'), s('Algenubi', 'Leo', 9.764, 23.774, 2.98, 'y'), s('Rasalas', 'Leo', 9.879, 26.007, 3.88, 'o'),
	s('Adhafera', 'Leo', 10.278, 23.417, 3.44, 'y'), s('Eta Leonis', 'Leo', 10.122, 16.763, 3.52, 'w'),
	s('Alphecca', 'CrB', 15.578, 26.715, 2.23, 'w'), s('Nusakan', 'CrB', 15.464, 29.106, 3.68, 'y'), s('Gamma Coronae Borealis', 'CrB', 15.712, 26.296, 3.84, 'b'),
	s('Delta Coronae Borealis', 'CrB', 15.827, 26.068, 4.63, 'y'), s('Theta Coronae Borealis', 'CrB', 15.549, 31.359, 4.14, 'b'),
	s('Kornephoros', 'Her', 16.504, 21.490, 2.77, 'y'), s('Zeta Herculis', 'Her', 16.688, 31.603, 2.81, 'y'), s('Eta Herculis', 'Her', 16.715, 38.922, 3.53, 'y'),
	s('Pi Herculis', 'Her', 17.251, 36.809, 3.16, 'o'), s('Epsilon Herculis', 'Her', 17.005, 30.926, 3.92, 'w'), s('Rasalgethi', 'Her', 17.244, 14.390, 3.48, 'r'),
	s('Rasalhague', 'Oph', 17.582, 12.560, 2.08, 'w'),
	s('Antares', 'Sco', 16.490, -26.432, 0.96, 'r'), s('Shaula', 'Sco', 17.560, -37.104, 1.63, 'b'), s('Lesath', 'Sco', 17.513, -37.296, 2.69, 'b'),
	s('Sargas', 'Sco', 17.622, -42.998, 1.87, 'y'), s('Dschubba', 'Sco', 16.006, -22.622, 2.32, 'b'), s('Graffias', 'Sco', 16.091, -19.806, 2.62, 'b'),
	s('Larawag', 'Sco', 16.836, -34.293, 2.29, 'o'), s('Mu Scorpii', 'Sco', 16.865, -38.047, 3.08, 'b'),
	s('Kaus Australis', 'Sgr', 18.403, -34.385, 1.85, 'b'), s('Nunki', 'Sgr', 18.921, -26.297, 2.02, 'b'), s('Ascella', 'Sgr', 19.044, -29.880, 2.60, 'w'),
	s('Kaus Media', 'Sgr', 18.350, -29.828, 2.70, 'o'), s('Kaus Borealis', 'Sgr', 18.466, -25.422, 2.81, 'o'), s('Phi Sagittarii', 'Sgr', 18.761, -26.991, 3.17, 'b'),
	s('Deneb Algedi', 'Cap', 21.784, -16.127, 2.87, 'w'), s('Dabih', 'Cap', 20.350, -14.781, 3.08, 'y'),
	s('Fomalhaut', 'PsA', 22.961, -29.622, 1.16, 'w'),
	// autumn
	s('Markab', 'Peg', 23.079, 15.205, 2.49, 'b'), s('Scheat', 'Peg', 23.063, 28.083, 2.42, 'r'), s('Algenib', 'Peg', 0.221, 15.184, 2.83, 'b'),
	s('Enif', 'Peg', 21.736, 9.875, 2.39, 'o'),
	s('Alpheratz', 'And', 0.140, 29.091, 2.06, 'b'), s('Mirach', 'And', 1.162, 35.621, 2.06, 'r'), s('Almach', 'And', 2.065, 42.330, 2.26, 'o'),
	s('Delta Andromedae', 'And', 0.655, 30.861, 3.27, 'o'),
	s('Mirfak', 'Per', 3.405, 49.861, 1.79, 'y'), s('Algol', 'Per', 3.136, 40.956, 2.12, 'b'), s('Epsilon Persei', 'Per', 3.964, 40.010, 2.89, 'b'),
	s('Zeta Persei', 'Per', 3.902, 31.884, 2.85, 'b'), s('Gamma Persei', 'Per', 3.080, 53.506, 2.93, 'y'), s('Delta Persei', 'Per', 3.715, 47.788, 3.01, 'b'),
	s('Hamal', 'Ari', 2.120, 23.462, 2.00, 'o'), s('Sheratan', 'Ari', 1.911, 20.808, 2.64, 'w'), s('Mesarthim', 'Ari', 1.892, 19.294, 3.9, 'w'),
	s('Diphda', 'Cet', 0.727, -17.987, 2.04, 'y'), s('Menkar', 'Cet', 3.038, 4.090, 2.53, 'r'),
	s('Arneb', 'Lep', 5.545, -17.822, 2.58, 'y'), s('Nihal', 'Lep', 5.471, -20.759, 2.84, 'y'),
	s('Alphard', 'Hya', 9.460, -8.659, 1.98, 'o'),
	s('Canopus', 'Car', 6.399, -52.696, -0.72, 'y'),
];
