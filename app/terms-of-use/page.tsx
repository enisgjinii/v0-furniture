"use client"

import { useI18n } from "@/contexts/i18n-context"

export default function TermsOfUsePage() {
  const { locale } = useI18n()

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        {locale === "sl" ? (
          // Slovenian Content
          <div className="prose prose-slate max-w-none">
            <h1 className="text-4xl font-bold mb-8">POGOJI UPORABE</h1>
            <p className="text-sm text-muted-foreground mb-8">za mojmizar.si</p>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Splošne določbe</h2>
              <p className="mb-4">
                Spletna stran mojmizar.si (v nadaljevanju: Spletna stran) je v lasti in jo upravlja [], kontakt:
                info@mojmizar.si (v nadaljevanju: Ponudnik).
              </p>
              <p className="mb-4">
                Z dostopom ali uporabo Spletne strani se uporabnik (v nadaljevanju: Uporabnik) v celoti strinja s temi
                Pogoji uporabe. Če se Uporabnik ne strinja s temi Pogoji, ne sme uporabljati Spletne strani.
              </p>
              <p className="mb-4">
                Uporaba Spletne strani je dovoljena samo osebam, starejšim od 16 let. Z uporabo Spletne strani Uporabnik
                potrjuje, da izpolnjuje ta pogoj.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Namen spletne strani</h2>
              <p className="mb-4">
                Spletna stran zagotavlja informacije o izdelkih in storitvah Ponudnika, omogoča poizvedbe, zahteve za
                ponudbe in lahko vključuje spletni obrazec za naročilo ali kontakt.
              </p>
              <p className="mb-4">
                Spletna stran je namenjena izključno informiranju in komunikaciji z obstoječimi in potencialnimi
                strankami — ne predstavlja pravno zavezujoče ponudbe, razen če je to izrecno navedeno.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Dostop in razpoložljivost</h2>
              <p className="mb-4">
                Ponudnik si prizadeva zagotoviti, da je Spletna stran vedno na voljo in deluje, vendar ne jamči
                neprekinjenega delovanja, vsebine brez napak ali trajnega dostopa.
              </p>
              <p className="mb-4">
                Ponudnik si pridržuje pravico, da kadar koli spremeni, začasno ustavi ali prekine kateri koli del
                Spletne strani brez predhodnega obvestila.
              </p>
              <p className="mb-4">
                Ponudnik ni odgovoren za kakršno koli škodo (neposredno ali posredno), ki izhaja iz nedelovanja, izgube
                podatkov ali prekinitev dostopa.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Uporaba vsebine</h2>
              <p className="mb-4">
                Vsa besedila, slike, risbe, logotipi, dizajni in druga vsebina na Spletni strani so last Ponudnika ali
                tretjih oseb, ki so dovolile uporabo.
              </p>
              <p className="mb-4">
                Uporabniki lahko vsebino Spletne strani pregledujejo, kopirajo ali tiskajo samo za osebne in
                nekomercialne namene, pod pogojem, da ostanejo vsa obvestila o avtorskih pravicah nedotaknjena.
              </p>
              <p className="mb-4">
                Kakršno koli drugo razmnoževanje, distribucija, spreminjanje ali javna uporaba vsebine je prepovedana
                brez pisnega soglasja Ponudnika.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Obveznosti uporabnika</h2>
              <p className="mb-4">Uporabnik se strinja, da bo Spletno stran uporabljal v skladu z:</p>
              <ul className="list-disc pl-6 mb-4">
                <li>veljavno slovensko in EU zakonodajo,</li>
                <li>moralnimi standardi,</li>
                <li>in temi Pogoji uporabe.</li>
              </ul>
              <p className="mb-4">Strogo prepovedano je:</p>
              <ul className="list-disc pl-6 mb-4">
                <li>nepooblaščen dostop do omejenih delov Spletne strani,</li>
                <li>poskusi spreminjanja ali poškodovanja funkcionalnosti Spletne strani,</li>
                <li>pošiljanje zlonamerne programske opreme, neželene pošte ali druge nezaželene vsebine,</li>
                <li>zbiranje podatkov o drugih uporabnikih brez soglasja.</li>
              </ul>
              <p className="mb-4">
                Ponudnik lahko omeji ali blokira dostop kateremu koli Uporabniku, ki krši ta pravila.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Povezave do spletnih strani tretjih oseb</h2>
              <p className="mb-4">
                Spletna stran lahko vsebuje povezave do spletnih strani tretjih oseb. Te povezave so zagotovljene
                izključno za priročnost in ne pomenijo podpore ali odgovornosti Ponudnika.
              </p>
              <p className="mb-4">
                Ponudnik ne nadzoruje ali jamči za točnost, zakonitost ali varnost povezanih strani.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Omejitev odgovornosti</h2>
              <p className="mb-4">
                Ponudnik si prizadeva zagotoviti točne in posodobljene informacije, vendar ne jamči za njihovo popolnost
                ali točnost.
              </p>
              <p className="mb-4">
                Vsa vsebina je zagotovljena "takšna, kot je". Ponudnik ni odgovoren za kakršne koli napake ali opustitve
                ali za kakršno koli škodo, ki izhaja iz uporabe ali nezmožnosti uporabe Spletne strani.
              </p>
              <p className="mb-4">
                Skupna odgovornost Ponudnika za kakršen koli zahtevek je omejena na znesek (če obstaja), ki ga je
                Uporabnik plačal za dostop do Spletne strani (kar je običajno 0 €).
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Spremembe Pogojev uporabe</h2>
              <p className="mb-4">
                Ponudnik si pridržuje pravico, da kadar koli spremeni te Pogoje uporabe brez predhodnega obvestila.
              </p>
              <p className="mb-4">
                Posodobljena različica bo objavljena na Spletni strani in začne veljati takoj po objavi.
              </p>
              <p className="mb-4">Uporabnik je odgovoren za redno preverjanje Pogojev.</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Veljavno pravo in pristojnost</h2>
              <p className="mb-4">Ti Pogoji se urejajo z zakoni Republike Slovenije.</p>
              <p className="mb-4">
                Vsak spor, ki izhaja iz uporabe Spletne strani, bo predmet izključne pristojnosti pristojnega sodišča na
                sedežu Ponudnika.
              </p>
            </section>

            <hr className="my-12 border-t-2" />

            <h1 className="text-4xl font-bold mb-8 mt-12">POLITIKA PIŠKOTKOV</h1>
            <p className="text-sm text-muted-foreground mb-8">za mojmizar.si</p>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Kaj so piškotki</h2>
              <p className="mb-4">
                Piškotki so majhne besedilne datoteke, ki jih večina spletnih strani shrani na vašo napravo (računalnik,
                telefon ali tablico), ko jih obiščete. Omogočajo strani, da prepozna vašo napravo in si zapomni vaše
                nastavitve za prihodnje obiske.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Vrste uporabljenih piškotkov</h2>
              <p className="mb-4">Spletna stran uporablja naslednje kategorije piškotkov:</p>

              <h3 className="text-xl font-semibold mb-3 mt-6">Nujni piškotki</h3>
              <p className="mb-4">
                Ti piškotki so potrebni za osnovno delovanje Spletne strani (npr. navigacija, pošiljanje obrazcev). Brez
                njih stran ne more pravilno delovati.
              </p>
              <p className="mb-4">→ Ti piškotki ne zahtevajo soglasja.</p>

              <h3 className="text-xl font-semibold mb-3 mt-6">Analitični piškotki</h3>
              <p className="mb-4">
                Uporabljajo se za zbiranje anonimnih statistik o tem, kako obiskovalci uporabljajo Spletno stran (npr.
                Google Analytics). To nam pomaga izboljšati delovanje in uporabnost.
              </p>
              <p className="mb-4">→ Nameščeni samo z vašim soglasjem.</p>

              <h3 className="text-xl font-semibold mb-3 mt-6">Funkcionalni piškotki</h3>
              <p className="mb-4">Uporabljajo se za pomnjenje vaših nastavitev (jezik, regija, izbire soglasja).</p>
              <p className="mb-4">→ Nameščeni samo z vašim soglasjem.</p>

              <h3 className="text-xl font-semibold mb-3 mt-6">Trženjski piškotki</h3>
              <p className="mb-4">Uporabljajo se za prilagojeno oglaševanje in merjenje učinkovitosti kampanj.</p>
              <p className="mb-4">→ Nameščeni samo z vašim izrecnim soglasjem.</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Upravljanje piškotkov</h2>
              <p className="mb-4">
                Ko prvič obiščete Spletno stran, se prikaže pasica, ki vam omogoča izbiro, katere kategorije piškotkov
                želite omogočiti.
              </p>
              <p className="mb-4">
                Svoje soglasje lahko kadar koli spremenite ali prekličete prek povezave za nastavitve piškotkov v nogi
                spletne strani.
              </p>
              <p className="mb-4">
                Piškotke lahko upravljate tudi v svojem brskalniku (npr. blokirate, izbrišete). Navodila so na voljo na
                spletnih straneh večine brskalnikov (Chrome, Firefox, Safari, Edge).
              </p>
              <p className="mb-4">
                Upoštevajte, da lahko onemogočanje piškotkov omeji določene funkcije Spletne strani.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Piškotki tretjih oseb</h2>
              <p className="mb-4">Spletna stran lahko uporablja piškotke tretjih oseb od:</p>
              <ul className="list-disc pl-6 mb-4">
                <li>Google Analytics (za statistiko prometa),</li>
                <li>YouTube ali Vimeo (za vdelane videoposnetke),</li>
                <li>Meta/Facebook Pixel (za analitiko oglaševanja).</li>
              </ul>
              <p className="mb-4">
                Te tretje osebe lahko obdelujejo podatke zunaj EU/EGP in zanje veljajo njihove lastne politike
                zasebnosti.
              </p>
              <p className="mb-4">Ponudnik ne nadzoruje njihove uporabe podatkov.</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Hranjenje podatkov in varnost</h2>
              <p className="mb-4">Piškotki se shranjujejo za čas, potreben za dosego njihovega namena:</p>
              <ul className="list-disc pl-6 mb-4">
                <li>sejni piškotki potečejo, ko zaprete brskalnik,</li>
                <li>trajni piškotki ostanejo shranjeni do 12 mesecev ali dokler jih ne izbrišete.</li>
              </ul>
              <p className="mb-4">
                Ponudnik ščiti vse zbrane informacije v skladu z GDPR in ZVOP-2 in jih ne prenaša nepooblaščenim osebam.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Spremembe Politike piškotkov</h2>
              <p className="mb-4">Ponudnik si pridržuje pravico, da po potrebi posodobi to Politiko piškotkov.</p>
              <p className="mb-4">Vse spremembe bodo objavljene na Spletni strani z datumom zadnje posodobitve.</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Kontakt</h2>
              <p className="mb-4">
                Za vsa vprašanja v zvezi s piškotki ali varstvom podatkov nas lahko kontaktirate na:
              </p>
              <p className="mb-2">[Ime podjetja]</p>
              <p className="mb-2">E-pošta: [vstavite e-pošto]</p>
              <p className="mb-2">Telefon: [vstavite telefon]</p>
              <p className="mb-2">Naslov: [vstavite naslov]</p>
            </section>
          </div>
        ) : (
          // English Content
          <div className="prose prose-slate max-w-none">
            <h1 className="text-4xl font-bold mb-8">TERMS OF USE</h1>
            <p className="text-sm text-muted-foreground mb-8">for mojmizar.si</p>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">General provisions</h2>
              <p className="mb-4">
                The website mojmizar.si (hereinafter: Website) is owned and operated by [], contact: info@mojmizar.si
                (hereinafter: Provider).
              </p>
              <p className="mb-4">
                By accessing or using the Website, the user (hereinafter: User) agrees to these Terms of Use in full. If
                the User does not agree with these Terms, they must not use the Website.
              </p>
              <p className="mb-4">
                Use of the Website is allowed only to persons over 16 years of age. By using the Website, the User
                confirms that they meet this condition.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Purpose of the website</h2>
              <p className="mb-4">
                The Website provides information on the Provider's products and services, enables inquiries, requests
                for quotations, and may include an online order or contact form.
              </p>
              <p className="mb-4">
                The Website is intended solely for information and communication with existing and potential clients —
                it does not represent a legally binding offer unless explicitly stated.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Access and availability</h2>
              <p className="mb-4">
                The Provider strives to ensure that the Website is available and operational at all times but does not
                guarantee uninterrupted operation, error-free content, or permanent access.
              </p>
              <p className="mb-4">
                The Provider reserves the right to modify, suspend, or terminate any part of the Website at any time
                without prior notice.
              </p>
              <p className="mb-4">
                The Provider is not responsible for any damage (direct or indirect) arising from downtime, data loss, or
                interruptions in access.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Use of content</h2>
              <p className="mb-4">
                All text, images, drawings, logos, designs, and other content on the Website are the property of the
                Provider or third parties who have granted permission for use.
              </p>
              <p className="mb-4">
                Users may view, copy, or print Website content only for personal and non-commercial purposes, provided
                all copyright notices remain intact.
              </p>
              <p className="mb-4">
                Any other reproduction, distribution, modification, or public use of the content is prohibited without
                written consent from the Provider.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">User obligations</h2>
              <p className="mb-4">The User agrees to use the Website in accordance with:</p>
              <ul className="list-disc pl-6 mb-4">
                <li>applicable Slovenian and EU law,</li>
                <li>moral standards,</li>
                <li>and these Terms of Use.</li>
              </ul>
              <p className="mb-4">The following is strictly prohibited:</p>
              <ul className="list-disc pl-6 mb-4">
                <li>unauthorised access to restricted parts of the Website,</li>
                <li>attempts to alter or damage the Website's functionality,</li>
                <li>sending malicious software, spam, or other unwanted content,</li>
                <li>collecting data about other users without consent.</li>
              </ul>
              <p className="mb-4">The Provider may restrict or block access to any User who violates these rules.</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Links to third-party websites</h2>
              <p className="mb-4">
                The Website may contain links to third-party websites. These links are provided solely for convenience
                and do not imply endorsement or responsibility of the Provider.
              </p>
              <p className="mb-4">
                The Provider does not control or guarantee the accuracy, legality, or security of linked sites.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Limitation of liability</h2>
              <p className="mb-4">
                The Provider endeavours to provide accurate and up-to-date information but does not guarantee its
                completeness or accuracy.
              </p>
              <p className="mb-4">
                All content is provided "as is". The Provider is not liable for any errors or omissions or for any
                damage resulting from the use or inability to use the Website.
              </p>
              <p className="mb-4">
                The total liability of the Provider for any claim is limited to the amount (if any) paid by the User for
                access to the Website (which is typically €0).
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Changes to the Terms of Use</h2>
              <p className="mb-4">
                The Provider reserves the right to modify these Terms of Use at any time without prior notice.
              </p>
              <p className="mb-4">
                The updated version will be published on the Website and takes effect immediately upon publication.
              </p>
              <p className="mb-4">It is the User's responsibility to check the Terms periodically.</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Governing law and jurisdiction</h2>
              <p className="mb-4">These Terms are governed by the laws of the Republic of Slovenia.</p>
              <p className="mb-4">
                Any dispute arising from the use of the Website shall be subject to the exclusive jurisdiction of the
                competent court in the Provider's registered seat.
              </p>
            </section>

            <hr className="my-12 border-t-2" />

            <h1 className="text-4xl font-bold mb-8 mt-12">COOKIE POLICY</h1>
            <p className="text-sm text-muted-foreground mb-8">for mojmizar.si</p>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">What are cookies</h2>
              <p className="mb-4">
                Cookies are small text files that most websites store on your device (computer, phone, or tablet) when
                you visit them. They allow the site to recognise your device and remember your preferences for future
                visits.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Types of cookies used</h2>
              <p className="mb-4">The Website uses the following categories of cookies:</p>

              <h3 className="text-xl font-semibold mb-3 mt-6">Essential cookies</h3>
              <p className="mb-4">
                These cookies are necessary for the basic operation of the Website (e.g., navigation, form submission).
                Without them, the site cannot function properly.
              </p>
              <p className="mb-4">→ These cookies do not require consent.</p>

              <h3 className="text-xl font-semibold mb-3 mt-6">Analytical cookies</h3>
              <p className="mb-4">
                Used to collect anonymous statistics on how visitors use the Website (e.g., Google Analytics). This
                helps us improve performance and usability.
              </p>
              <p className="mb-4">→ Installed only with your consent.</p>

              <h3 className="text-xl font-semibold mb-3 mt-6">Functional cookies</h3>
              <p className="mb-4">Used to remember your settings (language, region, consent choices).</p>
              <p className="mb-4">→ Installed only with your consent.</p>

              <h3 className="text-xl font-semibold mb-3 mt-6">Marketing cookies</h3>
              <p className="mb-4">Used for personalised advertising and measuring the effectiveness of campaigns.</p>
              <p className="mb-4">→ Installed only with your explicit consent.</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Managing cookies</h2>
              <p className="mb-4">
                When you first visit the Website, a banner appears allowing you to choose which categories of cookies to
                enable.
              </p>
              <p className="mb-4">
                You can change or withdraw your consent at any time via the cookie settings link in the website footer.
              </p>
              <p className="mb-4">
                You can also control cookies in your browser (e.g., block, delete). Instructions are available on the
                websites of most browsers (Chrome, Firefox, Safari, Edge).
              </p>
              <p className="mb-4">Please note that disabling cookies may limit certain functions of the Website.</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Third-party cookies</h2>
              <p className="mb-4">The Website may use third-party cookies from:</p>
              <ul className="list-disc pl-6 mb-4">
                <li>Google Analytics (for traffic statistics),</li>
                <li>YouTube or Vimeo (for embedded videos),</li>
                <li>Meta/Facebook Pixel (for advertising analytics).</li>
              </ul>
              <p className="mb-4">
                These third parties may process data outside the EU/EEA, and their own privacy policies apply.
              </p>
              <p className="mb-4">The Provider does not control their use of data.</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Data retention and security</h2>
              <p className="mb-4">Cookies are stored for the duration necessary to achieve their purpose:</p>
              <ul className="list-disc pl-6 mb-4">
                <li>session cookies expire when the browser is closed,</li>
                <li>persistent cookies remain stored for up to 12 months or until you delete them.</li>
              </ul>
              <p className="mb-4">
                The Provider protects all collected information in accordance with GDPR and ZVOP-2 and does not transfer
                it to unauthorised persons.
              </p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Changes to the Cookie Policy</h2>
              <p className="mb-4">The Provider reserves the right to update this Cookie Policy as needed.</p>
              <p className="mb-4">All changes will be published on the Website with the date of the last update.</p>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">Contact</h2>
              <p className="mb-4">For any questions regarding cookies or data protection, you can contact us at:</p>
              <p className="mb-2">[Company Name]</p>
              <p className="mb-2">E-mail: [insert email]</p>
              <p className="mb-2">Phone: [insert phone]</p>
              <p className="mb-2">Address: [insert address]</p>
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
