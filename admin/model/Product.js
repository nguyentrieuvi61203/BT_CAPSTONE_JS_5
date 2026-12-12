export class Product {
  constructor({
    id = "",
    name = "",
    price = 0,
    screen = "",
    backCamera = "",
    frontCamera = "",
    img = "",
    desc = "",
    type = "iphone",
  } = {}) {
    this.id = id;
    this.name = name;
    this.price = Number(price);
    this.screen = screen;
    this.backCamera = backCamera;
    this.frontCamera = frontCamera;
    this.img = img;
    this.desc = desc;
    this.type = type;
  }
}
