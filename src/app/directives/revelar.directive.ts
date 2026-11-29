import { Directive, ElementRef, OnDestroy, OnInit, inject } from '@angular/core';

/** Adiciona a classe "visivel" quando o elemento aparece na tela (animação em styles.css). */
@Directive({ selector: '[appRevelar]', host: { class: 'revelar' } })
export class RevelarDirective implements OnInit, OnDestroy {
  private readonly elemento = inject(ElementRef<HTMLElement>);
  private observador?: IntersectionObserver;

  ngOnInit(): void {
    const el = this.elemento.nativeElement;
    if (typeof IntersectionObserver === 'undefined') {
      el.classList.add('visivel');
      return;
    }
    this.observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting) {
          el.classList.add('visivel');
          this.observador?.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    this.observador.observe(el);
  }

  ngOnDestroy(): void {
    this.observador?.disconnect();
  }
}
