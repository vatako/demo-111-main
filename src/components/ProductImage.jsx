const fallback = "/picture.png";

export default function ProductImage({ product, className }) {
  const useFallback = (event) => {
    const image = event.currentTarget;
    if (image.getAttribute("src") !== fallback) {
      image.src = fallback;
    }
  };
  return <img className={className} src={product.image || fallback} alt={product.name} onError={useFallback} />;
}
