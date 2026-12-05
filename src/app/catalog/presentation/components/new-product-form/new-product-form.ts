import {Component, computed, effect, inject, input} from '@angular/core';
import {FormControl, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {ProductsStore} from '../../../application/products.store';
import {CatalogStore} from '../../../application/catalog.store';
import {IamStore} from '../../../../iam/application/iam.store';
import {ProductCategory, WEIGHT_CLASSES, WeightClass} from '../../../domain/model/product.entity';
import {glassTypeLabel} from '../../../domain/model/glass-type.entity';

/** Whole centimetres of one side of a sheet. */
const SHEET_SIDE = [Validators.required, Validators.min(1), Validators.max(1000), Validators.pattern(/^\d+$/)];

/**
 * Adds a product of one category to the sale catalog, without price: like a
 * new glass type, it shows "Sin precio" until the CEO prices it. A whole glass
 * sheet is a glass type and a size instead of a name.
 */
@Component({
  selector: 'app-new-product-form',
  imports: [ReactiveFormsModule, TranslatePipe, MatIconModule],
  templateUrl: './new-product-form.html',
  styleUrl: './new-product-form.css'
})
export class NewProductForm {
  readonly products = inject(ProductsStore);
  readonly catalog = inject(CatalogStore);
  readonly iam = inject(IamStore);

  readonly category = input.required<ProductCategory>();
  readonly weightClasses = WEIGHT_CLASSES;
  readonly glassLabel = glassTypeLabel;
  readonly isSheet = computed(() => this.category() === 'GLASS_SHEET');
  readonly needsSeries = computed(() => this.category() === 'ALUMINUM_SERIES');
  readonly hasBrand = computed(() => this.category() === 'ACCESSORY');
  readonly hasWeight = computed(() => this.category() === 'ALUMINUM_TRADITIONAL');

  readonly form = new FormGroup({
    code: new FormControl('', {nonNullable: true}),
    name: new FormControl('', {nonNullable: true, validators: [Validators.required]}),
    seriesId: new FormControl<number | null>(null),
    brand: new FormControl('', {nonNullable: true}),
    byRoll: new FormControl(false, {nonNullable: true}),
    weightClass: new FormControl<WeightClass>('LIGHT', {nonNullable: true}),
    glassTypeId: new FormControl<number | null>(null),
    widthCm: new FormControl<number | null>(null),
    heightCm: new FormControl<number | null>(null),
  });

  constructor() {
    this.catalog.ensureLoaded();
    // Each category asks for different fields: only those are required.
    effect(() => {
      const sheet = this.isSheet();
      const c = this.form.controls;
      c.seriesId.setValidators(this.needsSeries() ? [Validators.required] : []);
      c.name.setValidators(sheet ? [] : [Validators.required]);
      c.glassTypeId.setValidators(sheet ? [Validators.required] : []);
      c.widthCm.setValidators(sheet ? SHEET_SIDE : []);
      c.heightCm.setValidators(sheet ? SHEET_SIDE : []);
      for (const control of [c.seriesId, c.name, c.glassTypeId, c.widthCm, c.heightCm]) control.updateValueAndValidity();
    });
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const value = this.form.getRawValue();
    if (this.isSheet()) {
      const glass = this.catalog.glassTypes().find(g => g.id === Number(value.glassTypeId));
      if (!glass) return;
      this.products.createProduct({
        category: 'GLASS_SHEET', code: '', name: glassTypeLabel(glass), seriesId: null, brand: '', weightClass: null,
        glassTypeId: glass.id, widthCm: Number(value.widthCm), heightCm: Number(value.heightCm),
      });
      this.form.patchValue({widthCm: null, heightCm: null});
      this.form.markAsUntouched();
      return;
    }
    this.products.createProduct({
      category: this.category(), code: value.code, name: value.name,
      seriesId: value.seriesId === null ? null : Number(value.seriesId), brand: value.brand, weightClass: value.weightClass,
      byRoll: this.hasBrand() && value.byRoll
    });
    this.form.reset({code: '', name: '', seriesId: value.seriesId, brand: '', byRoll: value.byRoll, weightClass: 'LIGHT', glassTypeId: value.glassTypeId});
  }
}
