export function learnImageSrc(image) {
  return /^data:image\/(?:png|jpeg|webp);base64,/i.test(image)
    ? image
    : "/learn/" + image;
}
