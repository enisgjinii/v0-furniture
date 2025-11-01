"use client"

import { useI18n } from "@/contexts/i18n-context"

export default function TermsPage() {
  const { locale } = useI18n()

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">{/* Removed duplicate header title */}</div>

        {locale === "sl" ? (
          // Slovenian Content
          <div className="prose prose-slate max-w-none">
            <h1 className="text-4xl font-bold mb-8">Pogoji poslovanja</h1>
            <p className="text-sm text-muted-foreground mb-8">za spletno stran mojmizar.si</p>
            <p className="text-sm text-muted-foreground mb-8">Posodobljeno: 28.10.2025</p>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Uvodne določbe</h2>
              <p className="mb-4">
                Ti pogoji poslovanja (v nadaljevanju: Pogoji) urejajo razmerje med upraviteljem spletne strani
                mojmizar.si (v nadaljevanju: ponudnik) in uporabniki spletne strani oziroma kupci (v nadaljevanju:
                stranka).
              </p>
              <p className="mb-4">
                Spletno mesto omogoča naročanje mizarskih izdelkov, izdelkov po meri ter sorodnih storitev.
              </p>
              <div className="bg-muted p-4 rounded-lg my-4">
                <p className="font-semibold">Ponudnik: [ - ]</p>
                <p>Sedež: [ - ]</p>
                <p>Matična številka: [ - ]</p>
                <p>Davčna številka: [ - ]</p>
                <p>E-pošta: info@mojmizar.si</p>
              </div>
              <p className="mb-4">
                Z uporabo spletne strani in oddajo naročila se šteje, da se stranka z vsemi določili teh Pogojev v
                celoti strinja.
              </p>
              <p className="mb-4">
                Za vprašanja, ki niso posebej urejena, se uporabljajo določbe ZVPot-1, OZ, GDPR, ZVOP-2 in drugi
                veljavni predpisi Republike Slovenije.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Narava izdelkov in ponudbe</h2>
              <p className="mb-4">
                Izdelki ponudnika so unikatni in pogosto izdelani po meri, zato lahko pride do manjših odstopanj v
                barvi, strukturi, teksturi in dimenzijah, ki ne predstavljajo stvarne napake.
              </p>
              <p className="mb-4">Vsi opisi, slike in risbe so simbolični in informativni.</p>
              <p className="mb-4">
                Ponudnik si pridržuje pravico do manjših tehničnih ali estetskih sprememb, ki ne vplivajo na
                funkcionalnost izdelka.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Naročilo in sklenitev pogodbe</h2>
              <p className="mb-4">
                Stranka lahko naročilo odda prek spletnega obrazca, konfiguratorja, e-pošte ali osebno.
              </p>
              <p className="mb-4">
                Po prejemu naročila ponudnik pripravi ponudbo ali predračun z vsemi podatki o izdelku in plačilu.
              </p>
              <p className="mb-4">
                Pogodba velja kot sklenjena z dnem, ko stranka potrdi ponudbo ali izvede plačilo predračuna.
              </p>
              <p className="mb-4">
                Po potrditvi naročila spremembe (mere, barve, material) niso več mogoče, razen po posebnem dogovoru, ki
                lahko vključuje dodatne stroške.
              </p>
              <p className="mb-4">
                Ponudnik si pridržuje pravico zavrniti naročilo brez obrazložitve, zlasti če ugotovi, da izdelava ni
                izvedljiva ali če obstaja dvom v resničnost naročila.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Cene in plačila</h2>
              <p className="mb-4">Vse cene so v evrih (€) in vključujejo DDV, razen če je navedeno drugače.</p>
              <p className="mb-4">
                Plačilo se izvede na podlagi predračuna, ki ga ponudnik posreduje stranki po potrditvi naročila.
              </p>
              <p className="mb-4">
                Predplačilo v višini do 50 % vrednosti naročila se zahteva samo ob posebnem dogovoru med ponudnikom in
                stranko, kadar to narekuje vrsta naročila, zahtevnost izvedbe ali vrednost materialov.
              </p>
              <p className="mb-4">
                Če predplačilo ni dogovorjeno, se celotno plačilo izvede po dobavi ali prevzemu izdelka, skladno z
                dogovorom.
              </p>
              <p className="mb-4">
                Rok izdelave začne teči po potrditvi naročila in, če je dogovorjeno, po prejemu predplačila.
              </p>
              <p className="mb-4">
                Ponudnik si pridržuje pravico zahtevati delno ali celotno predplačilo v primerih večjih ali
                individualnih naročil.
              </p>
              <p className="mb-4">
                Cene na spletni strani so informativne in se lahko razlikujejo od končne ponudbe glede na materiale,
                spremembe ali individualne zahteve stranke.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Dobava in prevzem</h2>
              <p className="mb-4">
                Dobavni roki so informativni in niso bistvena sestavina pogodbe, razen če je izrecno zapisano drugače.
              </p>
              <p className="mb-4">
                Ponudnik ne odgovarja za zamude, ki so posledica višje sile, zamud dobaviteljev ali spremenjenih zahtev
                stranke.
              </p>
              <p className="mb-4">
                Stranka je dolžna ob prevzemu izdelka pregledati blago in morebitne vidne napake zapisati v dobavnico
                ali prevzemni zapisnik.
              </p>
              <p className="mb-4">Če stranka tega ne stori, se šteje, da je blago prevzela brez napak.</p>
              <p className="mb-4">
                Po prevzemu ponudnik ne sprejema reklamacij za napake, ki bi jih bilo mogoče ugotoviti ob pregledu.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Pravica do odstopa (v skladu z ZVPot-1)</h2>
              <p className="mb-4">
                Če gre za izdelek po meri, potrošnik nima pravice do odstopa od pogodbe v 14 dneh, skladno z 135. členom
                ZVPot-1.
              </p>
              <p className="mb-4">
                Pravica do odstopa se nanaša le na vnaprej izdelane izdelke, ki niso bili prilagojeni potrebam
                potrošnika.
              </p>
              <p className="mb-4">
                Če potrošnik kljub temu uveljavlja odstop, se mu lahko zaračunajo dejanski stroški materiala in dela, ki
                so že nastali.
              </p>
              <p className="mb-4">
                Odstop je možen samo pisno na elektronski naslov ponudnika z jasnim opisom zahtevka.
              </p>
              <p className="mb-4">
                V primeru utemeljenega odstopa ponudnik vrne plačani znesek v 14 dneh po potrditvi zahtevka.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Reklamacije in stvarne napake</h2>
              <p className="mb-4">
                Ponudnik odgovarja le za neskladnost blaga, ki obstaja v trenutku dobave in bistveno vpliva na
                uporabnost izdelka.
              </p>
              <p className="mb-4">
                Reklamacija mora biti podana pisno (e-pošta) v osmih dneh od prevzema blaga, z opisom napake in
                slikovnim dokazilom.
              </p>
              <p className="mb-4">
                Reklamacij, podanih po tem roku, ponudnik ni dolžan obravnavati, razen če zakon določa drugače.
              </p>
              <p className="mb-4">
                Reklamacija ni mogoča, če gre za naravne lastnosti lesa (barvna odstopanja, vozli, vlakna, patina),
                mehanske poškodbe po prevzemu, samovoljne posege stranke ali nepravilno vzdrževanje.
              </p>
              <p className="mb-4">
                V primeru utemeljene reklamacije ima ponudnik pravico do popravila izdelka ali zamenjave v razumnem
                roku.
              </p>
              <p className="mb-4">Vračilo kupnine je skrajni ukrep, če popravilo ali zamenjava nista mogoča.</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Garancija in vzdrževanje</h2>
              <p className="mb-4">
                Izdelki nimajo posebne garancije, razen če je izrecno navedena v ponudbi ali računu.
              </p>
              <p className="mb-4">
                Za neskladnost blaga velja zakonska odgovornost po ZVPot-1, vendar ne velja za obrabo in poškodbe, ki so
                posledica uporabe.
              </p>
              <p className="mb-4">Ponudnik nudi vzdrževalne storitve po dogovoru.</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Omejitev odgovornosti</h2>
              <p className="mb-4">
                Ponudnik ne odgovarja za posredno ali posledično škodo (izgubo dohodka, časa, podatkov ipd.).
              </p>
              <p className="mb-4">Skupna odgovornost ponudnika je omejena na vrednost naročila.</p>
              <p className="mb-4">
                Ponudnik ne prevzema odgovornosti za napake, ki nastanejo zaradi nepravilnega ravnanja stranke ali
                tretjih oseb.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Varovanje osebnih podatkov</h2>
              <p className="mb-4">Ponudnik obdeluje osebne podatke v skladu z GDPR in ZVOP-2.</p>
              <p className="mb-4">
                Podatki se uporabljajo izključno za namen izvedbe naročila in komunikacije s stranko.
              </p>
              <p className="mb-4">
                Podatki se ne posredujejo tretjim osebam, razen pogodbenim obdelovalcem (npr. dostavne službe).
              </p>
              <p className="mb-4">Stranka lahko kadar koli zahteva vpogled, popravek ali izbris svojih podatkov.</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Avtorske pravice in intelektualna lastnina</h2>
              <p className="mb-4">
                Vse vsebine (načrti, skice, risbe, besedila, slike) so last ponudnika in se ne smejo kopirati, deliti
                ali uporabljati brez pisnega dovoljenja.
              </p>
              <p className="mb-4">
                Pri izdelkih po meri vsi projektni načrti in tehnična dokumentacija ostanejo last ponudnika.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Izvensodno reševanje sporov</h2>
              <p className="mb-4">
                Ponudnik spoštuje ZVPot-1 in omogoča izvensodno reševanje sporov prek IRPS ali ZPS, vendar ne priznava
                nobenega izvajalca ADR kot izključno pristojnega.
              </p>
              <p className="mb-4">Za sodno reševanje sporov je pristojno sodišče v kraju sedeža ponudnika.</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Končne določbe</h2>
              <p className="mb-4">
                Ti pogoji veljajo od datuma objave na spletni strani in nadomeščajo vse prejšnje različice.
              </p>
              <p className="mb-4">Ponudnik si pridržuje pravico do sprememb brez predhodnega obvestila.</p>
              <p className="mb-4">Za razmerja med ponudnikom in stranko se uporablja pravo Republike Slovenije.</p>
            </section>
          </div>
        ) : (
          // English Content
          <div className="prose prose-slate max-w-none">
            <h1 className="text-4xl font-bold mb-8">Terms and Conditions</h1>
            <p className="text-sm text-muted-foreground mb-8">for mojmizar.si</p>
            <p className="text-sm text-muted-foreground mb-8">Updated: October 28, 2025</p>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Introductory Provisions</h2>
              <p className="mb-4">
                These Terms and Conditions (hereinafter: Terms) govern the relationship between the administrator of the
                mojmizar.si website (hereinafter: Provider) and users of the website or customers (hereinafter:
                Customer).
              </p>
              <p className="mb-4">
                The website enables ordering of carpentry products, custom-made products, and related services.
              </p>
              <div className="bg-muted p-4 rounded-lg my-4">
                <p className="font-semibold">Provider: [ - ]</p>
                <p>Headquarters: [ - ]</p>
                <p>Registration number: [ - ]</p>
                <p>Tax number: [ - ]</p>
                <p>Email: info@mojmizar.si</p>
              </div>
              <p className="mb-4">
                By using the website and placing an order, the Customer is deemed to fully agree with all provisions of
                these Terms.
              </p>
              <p className="mb-4">
                For matters not specifically regulated, the provisions of ZVPot-1, OZ, GDPR, ZVOP-2, and other
                applicable regulations of the Republic of Slovenia apply.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Nature of Products and Offers</h2>
              <p className="mb-4">
                The Provider's products are unique and often custom-made, so minor deviations in color, structure,
                texture, and dimensions may occur, which do not constitute a material defect.
              </p>
              <p className="mb-4">All descriptions, images, and drawings are symbolic and informative.</p>
              <p className="mb-4">
                The Provider reserves the right to make minor technical or aesthetic changes that do not affect the
                functionality of the product.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Order and Contract Conclusion</h2>
              <p className="mb-4">
                The Customer can place an order through the online form, configurator, email, or in person.
              </p>
              <p className="mb-4">
                After receiving the order, the Provider prepares an offer or estimate with all product and payment
                details.
              </p>
              <p className="mb-4">
                The contract is considered concluded on the day the Customer confirms the offer or makes payment of the
                estimate.
              </p>
              <p className="mb-4">
                After order confirmation, changes (dimensions, colors, material) are no longer possible, except by
                special agreement, which may include additional costs.
              </p>
              <p className="mb-4">
                The Provider reserves the right to refuse an order without explanation, especially if it determines that
                production is not feasible or if there is doubt about the authenticity of the order.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Prices and Payments</h2>
              <p className="mb-4">All prices are in euros (€) and include VAT, unless otherwise stated.</p>
              <p className="mb-4">
                Payment is made based on the estimate that the Provider sends to the Customer after order confirmation.
              </p>
              <p className="mb-4">
                Advance payment of up to 50% of the order value is required only by special agreement between the
                Provider and Customer, when dictated by the type of order, complexity of execution, or value of
                materials.
              </p>
              <p className="mb-4">
                If advance payment is not agreed upon, full payment is made after delivery or collection of the product,
                according to the agreement.
              </p>
              <p className="mb-4">
                The production deadline begins after order confirmation and, if agreed, after receipt of advance
                payment.
              </p>
              <p className="mb-4">
                The Provider reserves the right to require partial or full advance payment in cases of larger or
                individual orders.
              </p>
              <p className="mb-4">
                Prices on the website are informative and may differ from the final offer depending on materials,
                changes, or individual Customer requirements.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Delivery and Collection</h2>
              <p className="mb-4">
                Delivery deadlines are informative and are not an essential part of the contract, unless expressly
                stated otherwise.
              </p>
              <p className="mb-4">
                The Provider is not responsible for delays resulting from force majeure, supplier delays, or changed
                Customer requirements.
              </p>
              <p className="mb-4">
                The Customer is obliged to inspect the goods upon collection and record any visible defects in the
                delivery note or collection record.
              </p>
              <p className="mb-4">If the Customer fails to do so, the goods are considered accepted without defects.</p>
              <p className="mb-4">
                After collection, the Provider does not accept complaints for defects that could have been identified
                during inspection.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Right of Withdrawal (in accordance with ZVPot-1)</h2>
              <p className="mb-4">
                If it is a custom-made product, the consumer does not have the right to withdraw from the contract
                within 14 days, in accordance with Article 135 of ZVPot-1.
              </p>
              <p className="mb-4">
                The right of withdrawal applies only to pre-made products that have not been customized to the
                consumer's needs.
              </p>
              <p className="mb-4">
                If the consumer nevertheless exercises withdrawal, actual costs of materials and work already incurred
                may be charged.
              </p>
              <p className="mb-4">
                Withdrawal is only possible in writing to the Provider's email address with a clear description of the
                request.
              </p>
              <p className="mb-4">
                In case of justified withdrawal, the Provider refunds the paid amount within 14 days after confirmation
                of the request.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Complaints and Material Defects</h2>
              <p className="mb-4">
                The Provider is only responsible for non-conformity of goods that exists at the time of delivery and
                significantly affects the usability of the product.
              </p>
              <p className="mb-4">
                Complaints must be submitted in writing (email) within eight days of goods collection, with a
                description of the defect and photographic evidence.
              </p>
              <p className="mb-4">
                The Provider is not obliged to process complaints submitted after this deadline, unless otherwise
                required by law.
              </p>
              <p className="mb-4">
                Complaints are not possible if they concern natural properties of wood (color variations, knots, grain,
                patina), mechanical damage after collection, unauthorized Customer interventions, or improper
                maintenance.
              </p>
              <p className="mb-4">
                In case of a justified complaint, the Provider has the right to repair the product or replace it within
                a reasonable time.
              </p>
              <p className="mb-4">
                Refund of the purchase price is a last resort if repair or replacement is not possible.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Warranty and Maintenance</h2>
              <p className="mb-4">
                Products do not have a special warranty unless expressly stated in the offer or invoice.
              </p>
              <p className="mb-4">
                Legal liability for non-conformity of goods applies according to ZVPot-1, but does not apply to wear and
                damage resulting from use.
              </p>
              <p className="mb-4">The Provider offers maintenance services by agreement.</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Limitation of Liability</h2>
              <p className="mb-4">
                The Provider is not responsible for indirect or consequential damage (loss of income, time, data, etc.).
              </p>
              <p className="mb-4">The Provider's total liability is limited to the value of the order.</p>
              <p className="mb-4">
                The Provider does not assume responsibility for errors arising from improper handling by the Customer or
                third parties.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Personal Data Protection</h2>
              <p className="mb-4">The Provider processes personal data in accordance with GDPR and ZVOP-2.</p>
              <p className="mb-4">
                Data is used exclusively for the purpose of order execution and communication with the Customer.
              </p>
              <p className="mb-4">
                Data is not shared with third parties, except contractual processors (e.g., delivery services).
              </p>
              <p className="mb-4">
                The Customer can request access, correction, or deletion of their data at any time.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Copyright and Intellectual Property</h2>
              <p className="mb-4">
                All content (plans, sketches, drawings, texts, images) is the property of the Provider and may not be
                copied, shared, or used without written permission.
              </p>
              <p className="mb-4">
                For custom-made products, all project plans and technical documentation remain the property of the
                Provider.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Out-of-Court Dispute Resolution</h2>
              <p className="mb-4">
                The Provider respects ZVPot-1 and enables out-of-court dispute resolution through IRPS or ZPS, but does
                not recognize any ADR provider as exclusively competent.
              </p>
              <p className="mb-4">
                For judicial dispute resolution, the court at the Provider's headquarters is competent.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Final Provisions</h2>
              <p className="mb-4">
                These Terms are valid from the date of publication on the website and replace all previous versions.
              </p>
              <p className="mb-4">The Provider reserves the right to make changes without prior notice.</p>
              <p className="mb-4">
                The law of the Republic of Slovenia applies to the relationship between the Provider and Customer.
              </p>
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
