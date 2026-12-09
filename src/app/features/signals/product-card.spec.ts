import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PRODUCTS } from './catalog-data';
import { CartAddition, ProductCard } from './product-card';

describe('ProductCard', () => {
  const product = PRODUCTS[0]; // Mechanical keyboard, $129.00
  let fixture: ComponentFixture<ProductCard>;
  let el: HTMLElement;

  const addButton = () =>
    Array.from(el.querySelectorAll('button')).find((button) => button.textContent?.includes('to cart'));

  beforeEach(async () => {
    fixture = TestBed.createComponent(ProductCard);
    // setInput() is how tests (and dynamically created components) set signal inputs.
    fixture.componentRef.setInput('product', product);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('renders the product input', () => {
    expect(el.querySelector('h4')?.textContent).toContain('Mechanical keyboard');
    expect(el.textContent).toContain('$129.00');
    expect(el.textContent).toContain('Keyboards & mice');
    expect(el.textContent).not.toContain('Staff pick');
  });

  it('turns the bare "featured" attribute value ("") into true with booleanAttribute', async () => {
    fixture.componentRef.setInput('featured', '');
    await fixture.whenStable();

    expect(el.textContent).toContain('Staff pick');
  });

  it('binds the aliased input by its public name, "inCart"', async () => {
    fixture.componentRef.setInput('inCart', 2);
    await fixture.whenStable();

    expect(el.textContent).toContain('2 in your cart');
  });

  it('emits addToCart with the chosen quantity, then resets the quantity to 1', async () => {
    const emitted: CartAddition[] = [];
    fixture.componentInstance.addToCart.subscribe((addition) => emitted.push(addition));

    const increase = Array.from(el.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Increase'),
    );
    increase?.click();
    await fixture.whenStable();
    expect(addButton()?.textContent).toContain('Add 2 to cart');

    addButton()?.click();
    await fixture.whenStable();

    expect(emitted).toEqual([{ product, quantity: 2 }]);
    expect(addButton()?.textContent).toContain('Add 1 to cart');
  });
});
