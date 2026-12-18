/* eslint-disable ts-patterns/no-magic-numbers -- coordinate di impaginazione della schermata (720×1280): dati grafici, non logica */
import Phaser from 'phaser';
import { LINGUE, PERSONAGGI, impostaLingua, lingua, t } from '@giochi/carte';
import { COLORI, FONT_TITOLI, creaBottone, creaPannello, creaPillola, creaTastoAudio, suoni } from '@giochi/carte/phaser';
import { crazy, initCrazyGames } from '@giochi/crazygames';
import { OBIETTIVI, giornoDi, miglioreDiOggi, recordContro } from '../progressi';
import { Incontro } from '../regole/incontro';
import { TEXTURE, caricaRisorse } from './risorse';
import { creaInterruttore, mostraRegole } from './sovrapposizioni';
import { OGGETTI, quantiPosseduti } from '../collezione';
import { textureScelta, textureTovaglia } from './decorazioni';
import { mostraOsteria } from './finestraOsteria';
import { stato } from './stato';
import { TESTI } from '../testi';
import { aggiornaPagina } from '../pagina';
import { caricaFont } from '../font';
import { type DatiTavolo, INDICE_AVVERSARIO_SFIDA } from './TavoloScene';

const LIVELLO_MASSIMO = 4;
const GRIGIO_BLOCCATO = 0x555555;

/** Avvia l'SDK di CrazyGames (se presente), carica i progressi, prepara la grafica e mostra il menu. */
export class AvvioScene extends Phaser.Scene {
  /** Avversario mostrato nel menu; resta scelto tornando dal tavolo. */
  private static scelto = 0;
  private static pronto = false;

  constructor() {
    super('Avvio');
  }

  create(): void {
    if (AvvioScene.pronto) {
      this.menu();
      return;
    }
    const { width, height } = this.scale;
    const caricamento = this.add
      .text(width / 2, height / 2, t(TESTI.caricamento), { fontFamily: FONT_TITOLI, fontSize: '36px', color: COLORI.testoChiaro })
      .setOrigin(0.5);
    void this.prepara(caricamento);
  }

  private async prepara(caricamento: Phaser.GameObjects.Text): Promise<void> {
    crazy.loadingStart();
    await Promise.all([initCrazyGames(), (async () => {
      await caricaFont();
      await caricaRisorse(this);
    })()]);
    crazy.loadingStop();
    crazy.seguiMuto((muto) => suoni.setMutoPiattaforma(muto));
    stato.carica();
    // Si riparte dall'ultimo avversario sbloccato: è quello da battere.
    AvvioScene.scelto = stato.progressi.sbloccati - 1;
    AvvioScene.pronto = true;
    caricamento.destroy();
    this.menu();
  }

  private menu(): void {
    const { width, height } = this.scale;
    const cx = width / 2;
    const p = stato.progressi;
    this.add.image(cx, height / 2, textureTovaglia(this, p));
    this.add.image(645, 1212, textureScelta(p, 'mangiare')).setDisplaySize(104, 104).setAngle(20);
    this.add.image(76, 1214, textureScelta(p, 'bere')).setDisplaySize(100, 100);

    // Insegna dell'osteria.
    creaPannello(this, cx, 165, 600, 210);
    this.add
      .text(cx, 145, 'Tressette', { fontFamily: FONT_TITOLI, fontSize: '88px', fontStyle: 'bold italic', color: '#8e1f1f' })
      .setOrigin(0.5)
      .setShadow(3, 3, 'rgba(0,0,0,0.25)', 2);
    this.add.text(cx, 218, t(TESTI.sottotitolo), { fontFamily: FONT_TITOLI, fontSize: '34px', fontStyle: 'bold italic', color: '#6b4206' }).setOrigin(0.5);

    this.schedaAvversario(cx);
    this.bottoni(cx);
    creaTastoAudio(this, 662, 62);
    creaInterruttore(this, 66, 62, 84, () => lingua().toUpperCase(), () => {
      const prossima = LINGUE[(LINGUE.indexOf(lingua()) + 1) % LINGUE.length]!;
      impostaLingua(prossima);
      stato.aggiorna((x) => ({ ...x, lingua: prossima }));
      aggiornaPagina();
      this.scene.restart();
    });
  }

  /** Scheda dell'avversario scelto, con le frecce per cambiarlo. */
  private schedaAvversario(cx: number): void {
    const p = stato.progressi;
    const indice = AvvioScene.scelto;
    const avv = PERSONAGGI[indice]!;
    const bloccato = indice >= p.sbloccati;
    creaPannello(this, cx, 480, 600, 340);

    this.add.circle(cx + 4, 406, 72, 0x000000, 0.3);
    const ritratto = this.add.image(cx, 400, TEXTURE.ritratto(avv.id)).setDisplaySize(144, 144);
    const nome = { fontFamily: FONT_TITOLI, fontSize: '34px', fontStyle: 'bold', color: '#2b1d12' };
    this.add.text(cx, 500, t(avv.nome), nome).setOrigin(0.5);
    const stelle = '★'.repeat(avv.livello) + '☆'.repeat(LIVELLO_MASSIMO - avv.livello);
    this.add.text(cx, 540, stelle, { fontFamily: FONT_TITOLI, fontSize: '28px', color: '#c27c0e' }).setOrigin(0.5);

    const riga = { fontFamily: FONT_TITOLI, fontSize: '22px', fontStyle: 'italic', color: '#6b4206', align: 'center', wordWrap: { width: 480 } };
    if (bloccato) {
      ritratto.setTint(GRIGIO_BLOCCATO);
      this.add.text(cx, 400, '🔒', { fontSize: '64px' }).setOrigin(0.5);
      const precedente = PERSONAGGI[indice - 1]!;
      this.add.text(cx, 590, t(TESTI.siSblocca(precedente.nome)), riga).setOrigin(0.5);
    } else {
      this.add.text(cx, 582, t(avv.descrizione), riga).setOrigin(0.5);
      const r = recordContro(p, avv.id);
      if (r.vinte + r.perse > 0) {
        this.add.text(cx, 622, t(TESTI.record(r.vinte, r.perse)), { ...riga, fontStyle: 'bold', color: '#2b1d12' }).setOrigin(0.5);
      }
    }

    const cambia = (verso: number) => (): void => {
      AvvioScene.scelto = (indice + verso + PERSONAGGI.length) % PERSONAGGI.length;
      this.scene.restart();
    };
    creaBottone(this, cx - 245, 400, '‹', cambia(-1), { larghezza: 70, altezza: 90, dimensioneTesto: 60 });
    creaBottone(this, cx + 245, 400, '›', cambia(1), { larghezza: 70, altezza: 90, dimensioneTesto: 60 });
  }

  /** Mano di prova contro Peppino; poi si passa a `poi`, cioè a quello che si voleva giocare. */
  private provaGuidata(poi: DatiTavolo): void {
    suoni.sblocca();
    this.scene.start('Tavolo', { indiceAvversario: 0, guidata: true, poi } satisfies DatiTavolo);
  }

  private bottoni(cx: number): void {
    const p = stato.progressi;
    const indice = AvvioScene.scelto;
    const avv = PERSONAGGI[indice]!;
    const bloccato = indice >= p.sbloccati;
    const salvata = p.inCorso?.avversario === avv.id ? p.inCorso : null;

    const gioca = (dati: DatiTavolo): void => {
      suoni.sblocca();
      if (stato.progressi.tutorialVisto) return void this.scene.start('Tavolo', dati);
      // Alla primissima partita si gioca una mano di prova con Peppino, che spiega mentre si gioca.
      stato.aggiorna((x) => ({ ...x, tutorialVisto: true }));
      this.provaGuidata(dati);
    };

    if (!bloccato) {
      const etichetta = salvata ? t(TESTI.continua(salvata.totali[0], salvata.totali[1])) : t(TESTI.gioca);
      creaBottone(this, cx, 735, etichetta, () => {
        const incontro = salvata
          ? Incontro.ripristina(salvata.obiettivo, salvata.totali, salvata.smazzate)
          : new Incontro(stato.progressi.obiettivo);
        gioca({ indiceAvversario: indice, incontro });
      }, { larghezza: 400 });
      if (salvata) {
        const nuova = creaPillola(this, cx, 805, t(TESTI.ricomincia), 20);
        nuova.setSize(260, 44).setInteractive({ useHandCursor: true });
        nuova.on('pointerup', () => {
          stato.aggiorna((x) => ({ ...x, inCorso: null }));
          gioca({ indiceAvversario: indice, incontro: new Incontro(stato.progressi.obiettivo) });
        });
      }
    }

    // Sfida del giorno: una mano, stesse carte per tutti, contro il campione.
    const oggi = giornoDi(new Date());
    creaBottone(this, cx, 900, t(TESTI.sfidaDelGiorno), () => gioca({ indiceAvversario: INDICE_AVVERSARIO_SFIDA, sfida: oggi }), {
      larghezza: 440,
      altezza: 84,
      dimensioneTesto: 36,
    });
    const migliore = miglioreDiOggi(p, oggi);
    const dettaglio =
      migliore === null ? t(TESTI.sfidaSpiegazione) : t(TESTI.sfidaOggi(migliore, p.sfida.giorniDiFila));
    creaPillola(this, cx, 968, dettaglio, 18);

    // Opzioni, su due righe.
    const colonna = 135;
    const larghezza = 250;
    creaInterruttore(this, cx - colonna, 1028, larghezza, () => t(TESTI.aPunti(stato.progressi.obiettivo)), () => {
      const i = OBIETTIVI.indexOf(stato.progressi.obiettivo);
      stato.aggiorna((x) => ({ ...x, obiettivo: OBIETTIVI[(i + 1) % OBIETTIVI.length]! }));
    });
    creaInterruttore(this, cx + colonna, 1028, larghezza, () => t(TESTI.aiuti(stato.progressi.aiuti)), () => {
      stato.aggiorna((x) => ({ ...x, aiuti: !x.aiuti }));
    });
    creaInterruttore(this, cx - colonna, 1088, larghezza, () => t(TESTI.accusi(stato.progressi.accusi)), () => {
      stato.aggiorna((x) => ({ ...x, accusi: !x.accusi }));
    });
    creaInterruttore(this, cx + colonna, 1088, larghezza, () => t(TESTI.regole), () =>
      mostraRegole(this, undefined, () => this.provaGuidata({ indiceAvversario: Math.min(indice, p.sbloccati - 1) })),
    );

    // La tua osteria: tovaglie, carte e cose sul tavolo da sbloccare.
    creaInterruttore(this, cx, 1150, 440, () => t(TESTI.osteria(quantiPosseduti(stato.progressi), OGGETTI.length)), () =>
      mostraOsteria(this, () => this.scene.restart()),
    );
    if (p.novitaCollezione) {
      const nuovo = creaPillola(this, cx + 196, 1122, t(TESTI.nuovo), 16);
      this.tweens.add({ targets: nuovo, scale: 1.12, duration: 600, yoyo: true, repeat: -1 });
    }

    if (p.serieMigliore > 0) {
      const serie = t(TESTI.serie(p.serie, p.serieMigliore));
      this.add
        .text(cx, 1212, serie, { fontFamily: FONT_TITOLI, fontSize: '22px', fontStyle: 'bold', color: COLORI.testoChiaro })
        .setOrigin(0.5)
        .setShadow(2, 2, 'rgba(0,0,0,0.7)', 4);
    }
  }
}
