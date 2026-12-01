export interface LocationData {
  slug: string;
  town: string;
  countyOrRegion: string;
  withinBouquetRadius: boolean;
  postcodes: string;
  localNote: string;
}

export const locations: LocationData[] = [
  {
    slug: 'brentwood',
    town: 'Brentwood',
    countyOrRegion: 'Essex',
    withinBouquetRadius: true,
    postcodes: 'CM13–CM15',
    localNote:
      'Sitting just up the A12 and A1023 corridor from our Romford studio, Brentwood and the surrounding CM13–CM15 villages—including Shenfield, Hutton, and Warley—are firmly inside our personal 12-mile hand-delivery radius. We deliver custom bespoke and gothic bouquets directly to private residences and style weddings, aesthetic clinics, boutique hotels, and funeral tributes across the Brentwood area.',
  },
  {
    slug: 'chigwell',
    town: 'Chigwell',
    countyOrRegion: 'Essex',
    withinBouquetRadius: true,
    postcodes: 'IG7',
    localNote:
      'Connected directly via the A12 and Chigwell Road, IG7 is a short drive from our Romford worktable for both personal hand-delivered bouquets and full-scale event styling. Clients in Chigwell regularly commission us for bold bespoke and gothic bouquets, luxury salon and aesthetic clinic rotations, private celebrations, and wedding venue installations.',
  },
  {
    slug: 'gidea-park',
    town: 'Gidea Park',
    countyOrRegion: 'Essex',
    withinBouquetRadius: true,
    postcodes: 'RM2',
    localNote:
      'As our immediate neighbouring postcode in RM2, Gidea Park is only minutes from our Romford studio, allowing effortless hand-delivery for bespoke and gothic bouquets as well as studio collections by appointment. We also style private dinner tablescapes across the Exhibition Estate and provide dignified funeral tributes for local families.',
  },
  {
    slug: 'upminster',
    town: 'Upminster',
    countyOrRegion: 'Essex',
    withinBouquetRadius: true,
    postcodes: 'RM14',
    localNote:
      'Across RM14—and just minutes from Maylands Golf Club along the A127 corridor—our team regularly delivers custom bouquets and designs wedding and private event florals for Upminster hosts. We also coordinate directly with independent funeral directors serving Upminster and Cranham for personal sympathy tributes.',
  },
  {
    slug: 'hornchurch',
    town: 'Hornchurch',
    countyOrRegion: 'Essex',
    withinBouquetRadius: true,
    postcodes: 'RM11–RM12',
    localNote:
      'Borders away in RM11 and RM12, Hornchurch and Emerson Park sit right beside our Romford studio and within easy reach of Maylands Golf Club for wedding and celebration installations. Residents and businesses across Hornchurch enjoy direct hand-delivery of bespoke bouquets alongside weekly reception styling and local funeral director liaison.',
  },
  {
    slug: 'loughton',
    town: 'Loughton',
    countyOrRegion: 'Essex',
    withinBouquetRadius: true,
    postcodes: 'IG10',
    localNote:
      'On the edge of Epping Forest in IG10, Loughton sits inside our 12-mile Romford hand-delivery boundary via the M25 and A113. We deliver custom and dark-botanical bouquets to private homes, supply weekly florals to High Road boutiques and clinics, and style forest-edge weddings and marquees.',
  },
  {
    slug: 'epping',
    town: 'Epping',
    countyOrRegion: 'Essex',
    withinBouquetRadius: true,
    postcodes: 'CM16',
    localNote:
      'Reaching CM16 cleanly along the M25 and A121, our studio serves Epping for hand-delivered bespoke bouquets as well as countryside weddings, marquee receptions, and private estate celebrations around Epping Forest. We also work closely with funeral homes across Epping and North Weald to deliver natural, personal tributes.',
  },
  {
    slug: 'chelmsford',
    town: 'Chelmsford',
    countyOrRegion: 'Essex',
    withinBouquetRadius: false,
    postcodes: 'CM1–CM3',
    localNote:
      'Located straight up the A12 from our Romford studio, Chelmsford and its surrounding CM1–CM3 villages are a core destination for our full-service wedding floristry, sweeping staircase installations, and commercial floral contracts. While our hand-delivered bouquet service remains focused within 12 miles of Romford, our team travels across Chelmsford for country estate weddings, hotels, corporate events, and funeral tributes.',
  },
];
