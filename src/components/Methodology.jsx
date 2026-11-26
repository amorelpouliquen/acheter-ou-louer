export default function Methodology() {
  return (
    <article className="panel methodology">
      <section aria-labelledby="method-budget">
        <h2 id="method-budget">Un même budget pour les deux options</h2>
        <ol>
          <li><strong>Au départ.</strong> On utilise le même capital initial dans les deux simulations. Il correspond au plus élevé des deux montants à mobiliser. L’achat mobilise l’apport, les éventuels frais payés comptant et les frais de prêt. La location mobilise le dépôt et les frais d’entrée. Le capital inutilisé est placé.</li>
          <li><strong>Chaque mois.</strong> On compare tous les paiements logement. L’option la moins chère place la différence en fin de mois. Les deux portefeuilles suivent le même rendement annuel, converti en taux effectif mensuel. Cette règle s’applique aussi quand le prêt est terminé.</li>
          <li><strong>À l’horizon.</strong> Le patrimoine de l’acheteur est son épargne plus le prix de revente, après dette et frais éventuels. Celui du locataire est son épargne plus le dépôt récupéré. Le résultat affiche l’écart entre ces deux patrimoines.</li>
        </ol>
      </section>
      <section aria-labelledby="method-assumptions">
        <h2 id="method-assumptions">Les hypothèses qui comptent</h2>
        <p>Le prêt est amortissable, à taux nominal fixe et à échéances mensuelles. Les frais d’acquisition et d’agence peuvent être financés ou payés comptant. Le dossier et la garantie sont payés au départ si le projet nécessite un emprunt.</p>
        <p>Le loyer et les charges évoluent à chaque anniversaire. Le prix du bien évolue mensuellement. Les travaux ponctuels sont imputés en fin d’année, sans gain automatique sur la valeur du bien. Les frais de revente s’appliquent au prix projeté. L’indemnité saisie s’applique si le prêt reste à rembourser.</p>
        <p>Le cadre est celui d’une résidence principale en France. La projection suppose une revente qui bénéficie de l’exonération applicable à la résidence principale. Le rendement de l’épargne est une hypothèse nette de frais et de fiscalité. Pour afficher les euros d’aujourd’hui, on actualise les soldes avec l’inflation générale choisie.</p>
        <p>Les taux proposés servent de point de départ. Adaptez-les à votre offre de prêt, à votre bail et à votre zone. Le modèle suppose que vous pouvez financer chaque dépense et placer l’écart tous les mois. Il ne vérifie pas l’accord de la banque et ne valorise pas la mobilité résidentielle.</p>
      </section>
      <section aria-labelledby="method-check">
        <h2 id="method-check">Lire un résultat proche</h2>
        <p>Le graphique donne le patrimoine net pour une revente à chaque date. Le tableau de sensibilité recalcule les deux options quand une hypothèse varie d’un point. Un changement de camp signale un choix dépendant des prévisions. En dessous de 0,50 € d’écart, l’écran indique un équilibre à l’euro près.</p>
        <ul className="source-links">
          <li><a href="https://www.notaires.fr/fr/immobilier-fiscalite/financement/acquerir-en-frais-de-notaire-reduits">Frais d’acquisition dans le neuf et l’ancien · Notaires de France</a></li>
          <li><a href="https://www.anil.org/votre-besoin/acheter/financement/faites-vos-comptes/">Budget et financement d’un achat · ANIL</a></li>
          <li><a href="https://www.insee.fr/fr/information/1300612">Révision d’un loyer d’habitation · Insee</a></li>
          <li><a href="https://www.amf-france.org/fr/espace-epargnants/lexique-simulateurs-et-outils-pratiques/nos-simulateurs">Rendement et frais d’un placement · AMF</a></li>
          <li><a href="https://www.impots.gouv.fr/particulier/plus-values-exonerees">Exonération de la résidence principale · impots.gouv.fr</a></li>
        </ul>
      </section>
      <section id="confidentialite" tabIndex={-1} aria-labelledby="method-privacy">
        <h2 id="method-privacy">Vos données</h2>
        <p>La simulation est calculée dans votre navigateur. Les simulations que vous enregistrez restent sur cette adresse et dans ce navigateur. Vous pouvez les supprimer depuis « Mes simulations ».</p>
        <p>Un nouveau lien partagé contient les paramètres du scénario dans la partie de l’adresse après le caractère #. Le navigateur ne transmet pas cette partie au serveur. Toute personne qui possède le lien peut lire les montants. Le nom de la simulation est exclu.</p>
      </section>
    </article>
  )
}
