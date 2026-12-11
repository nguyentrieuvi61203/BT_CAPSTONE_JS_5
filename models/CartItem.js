export class CartItem {
  constructor(product, quantity = 1) {
    this.id = product.id;
    this.name = product.name;
    this.price = Number(product.price);
    this.img = product.img;
    this.type = product.type;
    this.quantity = Number(quantity);
  }

  getTotal() {
    return this.price * this.quantity;
  }
}
