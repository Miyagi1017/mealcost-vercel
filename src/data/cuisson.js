// Minuteurs et dressage de chaque recette.
// etapes : une entrée par étape de la fiche, avec ses minuteurs [élément, feu, minutes].
// Une étape vide est une préparation sans minuteur.
// dressage : [contenant, gestes, conseil final].

export const CUISSON = {
  'boeuf-bourguignon': {
    etapes: [
      [['Viande par lots', 'feu vif', 10], ['Oignons & carottes', 'feu moyen', 5]],
      [['Farine', 'feu moyen', 1], ['Mijotage au vin', 'feu très doux', 120]],
      [['Champignons', 'feu vif', 5], ['Fin de mijotage', 'feu très doux', 30]],
      [['Réduction de la sauce', 'à découvert', 10]],
    ],
    dressage: ['Assiette creuse chaude', ['Déposez la garniture de pommes de terre ou de pâtes sur un côté.', 'Disposez la viande, puis les carottes et les champignons.', 'Nappez de sauce réduite sans noyer la garniture.'], 'Un peu de persil haché apporte de la fraîcheur.'],
  },
  'ramen-miso-oeuf-mollet': {
    etapes: [
      [['Infusion dashi & gingembre', 'à couvert, sans bouillir', 5]],
      [['Nouilles udon', 'eau bouillante', 3]],
      [['Œufs mollets', 'frémissement', 6.5], ['Bain glacé', 'choc froid', 3], ['Marinade soja & mirin', 'repos', 15]],
      [['Pak choï', 'blanchi', 1.5]],
    ],
    dressage: ['Bol préchauffé', ['Réchauffez les bols à l’eau chaude 1 min, puis essuyez-les.', 'Formez un nid de nouilles au centre sans les tasser.', 'Versez le bouillon brûlant sur le bord du bol.', 'Disposez les demi-œufs, le pak choï, le nori et la cébette.'], 'Servez aussitôt avec un filet d’huile de sésame grillé.'],
  },
  'pates-pesto-pignons': {
    etapes: [[['Pignons de pin', 'à sec, feu doux', 3]], [], [['Rigatoni al dente', 'eau bouillante', 11]], []],
    dressage: ['Assiette creuse tiède', ['Déposez les pâtes nappées à la pince pour créer du volume.', 'Parsemez de pignons dorés et de parmesan.', 'Ajoutez 3 à 4 feuilles de basilic frais au sommet.'], 'Servez immédiatement pour garder une sauce souple.'],
  },
  'curry-vert-thai-poulet': {
    etapes: [[['Pâte de curry', 'feu moyen', 1]], [['Poulet au lait de coco', 'frémissement', 10]], [['Aubergines thaï', 'feu doux', 6]], [['Riz jasmin', 'feu doux, couvert', 12]]],
    dressage: ['Bol large ou assiette creuse', ['Moulez le riz en dôme sur un côté de l’assiette.', 'Nappez l’autre moitié de curry, de poulet et d’aubergines.', 'Terminez par le basilic thaï et les lamelles de piment.'], 'Un trait de citron vert au dernier moment réveille les épices.'],
  },
  'paella-valenciana': {
    etapes: [[['Poulet & lapin', 'feu vif', 10]], [['Sofrito', 'feu moyen', 5]], [['Riz bomba', 'feu moyen, sans remuer', 18]], [['Repos sous un torchon', 'hors du feu', 5], ['Socarrat', 'feu vif', 1]]],
    dressage: ['La paella, au centre de la table', ['Répartissez les morceaux de viande en surface.', 'Ajoutez le romarin et des quartiers de citron sur le bord.', 'Grattez le fond pour servir à chacun un peu de socarrat.'], 'Servez directement dans le plat de cuisson.'],
  },
  falafel: {
    etapes: [[], [], [['Falafels, par fournée', 'huile à 170 °C', 4]], []],
    dressage: ['Grand plat à partager', ['Étalez la sauce tahini en virgule au fond du plat.', 'Disposez les falafels encore chauds par-dessus.', 'Entourez de crudités et de pain pita tiède.'], 'Ajoutez un filet de citron juste avant de servir.'],
  },
  moussaka: {
    etapes: [[['Aubergines au sel', 'repos', 20], ['Aubergines, 1re face', 'plaque chaude', 4], ['Aubergines, 2e face', 'plaque chaude', 4]], [['Farce à l’agneau', 'feu doux', 20]], [], [['Cuisson au four', '180 °C', 35], ['Repos', 'hors du four', 15]]],
    dressage: ['Assiette plate', ['Découpez une part nette après le repos.', 'Soulevez-la avec une spatule large pour garder les couches.', 'Posez une petite salade verte à côté.'], 'Tiède, la moussaka se tient mieux que brûlante.'],
  },
  'fish-and-chips': {
    etapes: [[['Frites, 1er bain', 'huile à 140 °C', 6]], [['Repos de la pâte', 'repos', 10]], [['Cabillaud', 'huile à 180 °C', 5]], [['Frites, 2e bain', 'huile à 180 °C', 3]]],
    dressage: ['Plat garni de papier', ['Égouttez les frites et salez-les aussitôt.', 'Posez le poisson sur les frites pour qu’il reste croustillant.', 'Servez les petits pois et la sauce tartare à part.'], 'Ajoutez le citron à table, pas avant.'],
  },
  'tacos-al-pastor': {
    etapes: [[['Piments guajillo', 'eau chaude', 15], ['Marinade du porc', 'au frais', 240]], [['Porc, 1re face', 'feu vif', 3], ['Porc, 2e face', 'feu vif', 3], ['Ananas', 'feu vif', 2]], [], []],
    dressage: ['Planche ou grande assiette', ['Alignez les tortillas chaudes, légèrement superposées.', 'Garnissez de porc, puis d’ananas doré.', 'Finissez par l’oignon et la coriandre.'], 'Présentez la salsa et le citron vert à part.'],
  },
  feijoada: {
    etapes: [[], [['Viandes', 'eau bouillante', 5]], [['Mijotage', 'feu doux', 90]], [['Riz blanc', 'feu doux, couvert', 12], ['Farofa', 'à sec', 2]]],
    dressage: ['Assiette creuse', ['Placez le riz sur un côté de l’assiette.', 'Servez les haricots et les viandes à côté.', 'Ajoutez les quartiers d’orange et la farofa.'], 'L’orange allège la richesse du plat.'],
  },
  'jollof-rice': {
    etapes: [[], [['Concentré de tomate', 'feu moyen', 2], ['Réduction de la sauce', 'feu moyen', 10]], [['Riz', 'feu doux, couvert', 25]], [['Plantain, 1re face', 'feu moyen', 2], ['Plantain, 2e face', 'feu moyen', 2]]],
    dressage: ['Assiette plate', ['Égrenez le riz puis moulez-le dans un bol.', 'Démoulez au centre de l’assiette.', 'Disposez les rondelles de plantain autour.'], 'Le riz légèrement accroché au fond est le plus parfumé.'],
  },
  'injera-doro-wat': {
    etapes: [[['Oignons à sec', 'feu doux', 15]], [['Berbere & beurre', 'feu doux', 3]], [['Poulet', 'feu doux, couvert', 45]], [['Œufs durs', 'eau bouillante', 9], ['Œufs dans le ragoût', 'feu doux', 10]]],
    dressage: ['Grand plateau', ['Étalez une injera sur tout le plateau.', 'Servez le doro wat au centre, avec les œufs entiers.', 'Répartissez les lentilles et les légumes autour.'], 'Roulez une seconde injera pour se servir à la main.'],
  },
  'pho-bo': {
    etapes: [[['Gingembre & oignons', 'à sec, feu vif', 8]], [['Os de bœuf', 'eau bouillante', 5], ['Bouillon', 'feu très doux', 150]], [['Nouilles de riz', 'eau bouillante', 5]], []],
    dressage: ['Grand bol préchauffé', ['Placez les nouilles au fond du bol.', 'Étalez les tranches de bœuf cru dessus, sans les empiler.', 'Versez le bouillon bouillant directement sur la viande.'], 'Servez herbes, citron vert et pousses de soja à part.'],
  },
  'kimchi-jjigae': {
    etapes: [[['Poitrine de porc', 'feu moyen', 5]], [['Kimchi & gochujang', 'feu moyen', 3]], [['Ragoût', 'frémissement', 15], ['Tofu & oignon', 'feu doux', 5]], []],
    dressage: ['Cocotte ou pot en grès', ['Gardez les cubes de tofu visibles en surface.', 'Parsemez de cébette.', 'Servez le riz dans un bol séparé.'], 'Apportez le pot encore frémissant à table.'],
  },
  'pierogi-ruskie': {
    etapes: [[['Pétrissage', 'à la main', 8], ['Repos de la pâte', 'sous un torchon', 30]], [['Pommes de terre', 'eau bouillante', 20]], [], [['Pierogi, une fois remontés', 'eau bouillante', 2], ['Dorure au beurre', 'feu moyen', 4]]],
    dressage: ['Assiette plate chaude', ['Disposez les pierogi en éventail.', 'Couvrez d’oignons dorés au beurre.', 'Ajoutez une cuillère de crème et la ciboulette.'], 'Servez sans attendre : la pâte sèche vite.'],
  },
  goulash: {
    etapes: [[['Oignons', 'feu moyen', 8]], [['Bœuf', 'feu vif', 5]], [['Mijotage', 'feu doux, couvert', 60], ['Pommes de terre', 'feu doux', 30]], []],
    dressage: ['Bol profond', ['Servez la viande et les pommes de terre, puis la sauce.', 'Ajoutez le persil frais.', 'Posez le pain sur le bord du bol.'], 'Une cuillère de crème aigre adoucit le paprika.'],
  },
  'couscous-royal': {
    etapes: [[['Ras el-hanout', 'feu moyen', 2]], [['Bouillon & légumes', 'feu doux', 40], ['Avec les merguez', 'feu doux', 20]], [['Semoule', 'vapeur', 20]], []],
    dressage: ['Grand plat rond', ['Formez un dôme de semoule et creusez-en le sommet.', 'Placez les viandes au centre et les légumes tout autour.', 'Arrosez d’une louche de bouillon.'], 'Servez le reste du bouillon et la harissa à part.'],
  },
  'butter-chicken': {
    etapes: [[['Marinade', 'repos', 30]], [['Poulet, 1re face', 'feu vif', 5], ['Poulet, 2e face', 'feu vif', 5]], [['Sauce', 'feu doux', 10], ['Sauce & poulet', 'feu doux', 10]], [['Riz basmati', 'feu doux, couvert', 12]]],
    dressage: ['Bol creux', ['Servez le poulet bien nappé de sauce.', 'Tracez un filet de crème en spirale.', 'Parsemez de coriandre et posez le naan à côté.'], 'Présentez le riz à part pour garder la sauce onctueuse.'],
  },
  'pad-thai': {
    etapes: [[['Nouilles de riz', 'eau tiède', 15]], [], [['Sauté', 'feu vif', 3]], []],
    dressage: ['Assiette plate', ['Déposez les nouilles en nid au centre.', 'Placez les crevettes sur le dessus.', 'Ajoutez cacahuètes, pousses de soja et citron vert sur le côté.'], 'Chacun dose son piment à table.'],
  },
  ceviche: {
    etapes: [[], [], [['Marinade au citron vert', 'au frais', 4]], []],
    dressage: ['Assiette creuse froide', ['Placez l’assiette 10 min au réfrigérateur.', 'Déposez le poisson au centre avec un peu de leche de tigre.', 'Ajoutez l’oignon rouge, puis le maïs et la patate douce autour.'], 'Servez dès la fin de la marinade.'],
  },
  ratatouille: {
    etapes: [[], [['Aubergine', 'feu moyen', 5], ['Courgettes', 'feu moyen', 5], ['Poivrons', 'feu moyen', 5], ['Oignon & ail', 'feu doux', 3]], [['Mijotage', 'feu doux', 25]], [['Repos', 'hors du feu', 10]]],
    dressage: ['Assiette creuse', ['Servez la ratatouille en petit dôme.', 'Ajoutez quelques feuilles de basilic entières.', 'Terminez par un filet d’huile d’olive.'], 'Elle est encore meilleure le lendemain.'],
  },
  'soupe-oignon-gratinee': {
    etapes: [[['Oignons', 'feu doux', 25]], [['Farine', 'feu moyen', 1], ['Mijotage', 'feu doux', 20]], [['Gratin', 'gril du four', 5]], [['Repos', 'hors du four', 2]]],
    dressage: ['Bol allant au four', ['Remplissez les bols aux trois quarts.', 'Posez le pain bien à plat, puis couvrez de fromage jusqu’au bord.', 'Servez le bol gratiné sur une assiette.'], 'Attention, le bol sort brûlant du four.'],
  },
  'poulet-yassa': {
    etapes: [[['Marinade', 'au frais', 120]], [['Poulet, 1re face', 'feu vif', 5], ['Poulet, 2e face', 'feu vif', 5]], [['Oignons', 'feu moyen', 10], ['Mijotage', 'feu doux, couvert', 30]], [['Riz blanc', 'feu doux, couvert', 12]]],
    dressage: ['Grand plat', ['Étalez le riz au fond du plat.', 'Posez le poulet, puis couvrez d’oignons fondants.', 'Ajoutez un quartier de citron par personne.'], 'Servez un peu de sauce à part.'],
  },
  okonomiyaki: {
    etapes: [[], [['1re face', 'feu moyen, couvert', 5]], [['2e face', 'feu moyen', 5]], []],
    dressage: ['Assiette plate chaude', ['Glissez la galette, côté porc vers le haut.', 'Nappez de sauce, puis tracez la mayonnaise en zigzag.', 'Terminez par la bonite et la cébette.'], 'Coupez en parts directement dans l’assiette.'],
  },
  'pad-kra-pao-poulet': {
    etapes: [[['Riz', 'feu doux, couvert', 12], ['Repos du riz', 'hors du feu', 5]], [['Poulet', 'feu vif', 5]], [['Sauce', 'feu vif', 0.5]], [['Œufs frits', 'feu vif', 2]]],
    dressage: ['Assiette plate', ['Moulez le riz et démoulez-le au centre.', 'Servez le poulet au basilic à côté.', 'Posez l’œuf frit sur le riz.'], 'Percez le jaune à table pour lier le tout.'],
  },
  'ramen-poulet': {
    etapes: [[['Poulet poché', 'frémissement', 30]], [['Œufs mollets', 'eau bouillante', 6.5]], [['Champignons', 'frémissement', 5]], [['Nouilles ramen', 'eau bouillante', 3]]],
    dressage: ['Bol préchauffé', ['Répartissez les nouilles au fond des bols.', 'Versez le bouillon, puis ajoutez le poulet effiloché.', 'Terminez par l’œuf et les cébettes.'], 'Servez tout de suite, avant que les nouilles ramollissent.'],
  },
  'lasagnes-bolognaise': {
    etapes: [[['Ragù', 'feu doux', 60]], [['Beurre & farine', 'feu moyen', 1]], [], [['Cuisson au four', '180 °C', 35], ['Repos', 'hors du four', 10]]],
    dressage: ['Assiette plate chaude', ['Coupez des parts nettes après le repos.', 'Soulevez-les avec une spatule large.', 'Ajoutez un peu de parmesan râpé.'], 'Une salade verte équilibre le plat.'],
  },
  'tajine-poulet-olives': {
    etapes: [[['Marinade', 'repos', 15]], [['Oignons', 'feu doux', 5]], [['Mijotage', 'feu doux, couvert', 35]], [['Citron & olives', 'à découvert', 10]]],
    dressage: ['Plat à tajine', ['Placez les morceaux de poulet au centre.', 'Répartissez les olives et les lanières de citron.', 'Arrosez de sauce et parsemez de coriandre.'], 'Servez avec du pain pour la sauce.'],
  },
  'dal-lentilles-corail': {
    etapes: [[['Lentilles corail', 'frémissement', 15]], [['Oignon, ail & gingembre', 'feu moyen', 5]], [['Dal au lait de coco', 'feu doux', 5], ['Riz', 'feu doux, couvert', 12]], [['Cumin', 'huile chaude', 0.5]]],
    dressage: ['Bol creux', ['Servez le dal bien chaud dans le bol.', 'Versez le tadka en spirale sur le dessus.', 'Placez le riz sur un côté ou dans un bol à part.'], 'Un trait de citron apporte du relief.'],
  },
  'larb-poulet': {
    etapes: [[['Riz gluant', 'vapeur', 25]], [['Riz grillé', 'à sec', 10]], [['Poulet haché', 'feu moyen', 6]], []],
    dressage: ['Assiette plate', ['Servez le larb tiède en petit dôme.', 'Parsemez de riz grillé et d’herbes fraîches.', 'Présentez le riz gluant dans un bol à part.'], 'Quelques feuilles de salade servent à le manger à la main.'],
  },
  thieboudiene: {
    etapes: [[['Poisson, 1re face', 'feu vif', 3], ['Poisson, 2e face', 'feu vif', 3]], [['Oignons & tomate', 'feu moyen', 10]], [['Légumes', 'frémissement', 20], ['Légumes & poisson', 'frémissement', 10]], [['Riz', 'feu doux, couvert', 20]]],
    dressage: ['Grand plat à partager', ['Étalez le riz sur tout le plat.', 'Posez le poisson au centre.', 'Disposez les légumes en couronne.'], 'Servez à part la croûte dorée du fond de la marmite.'],
  },
  'pates-carbonara': {
    etapes: [[['Pâtes', 'eau bouillante', 9]], [['Lardons', 'à sec', 5]], [], []],
    dressage: ['Assiette creuse tiède', ['Enroulez les pâtes à la pince au centre.', 'Répartissez les lardons sur le dessus.', 'Terminez par du parmesan et du poivre noir.'], 'Servez sans attendre : la sauce fige en refroidissant.'],
  },
};
