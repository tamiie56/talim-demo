// Free-to-use photos from Pexels (https://www.pexels.com). Replace any ID with your own later,
// or point to local files in /public/images/ by changing the px() helper.
export const px = (id, w = 800) => (typeof id === "string" && id.startsWith("http")
  ? id // a full image link (for example a portrait from randomuser.me)
  : `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`);

export const photos = {
  hero: 4778621,
  cta: 7972537,
  categories: {
    primary: 8471855,
    junior: 8617845,
    ssc: 8419207,
    hsc: 8419209,
    madrasa: 6929180,
    technical: 6208699,
    "admission-medical": 5215016,
    "admission-engineering": 6208726,
    "admission-university": 7972537,
    university: 7972494,
    bcs: 3471028,
    bank: 5676678,
    "govt-job": 8423098,
    ielts: 7973203,
    english: 5306432,
    skills: 4778635,
  },
};
