import { createFileRoute, Link } from "@tanstack/react-router";
import { InfoPage } from "@/components/InfoPage";
import { BRAND } from "@/config/brand";
import { pageHead, SITE_ORIGIN } from "@/lib/seo";

const C = BRAND.contact;
const HEADING = "DMCA Takedown Policy & Report";
const INTRO = `How to report copyright infringement on ${BRAND.siteName}, what your notice must include, and how to dispute a removal.`;

const REPORT_BODY = `1. The copyrighted work (title, description and a link to the original):

2. The exact ${SITE_ORIGIN} page address(es) of the material to remove:

3. My full name, company (if any), postal address, phone number and email:

4. I am the copyright owner, or I am authorised to act for the owner (say which):

5. I have a good faith belief that the use of the material described above is not authorised by the copyright owner, its agent, or the law.

6. The information in this notice is accurate and, under penalty of perjury, I am the owner, or authorised to act on behalf of the owner, of an exclusive right that is allegedly infringed.

7. Signature (type your full legal name) and date:
`;
const REPORT_HREF = `mailto:${C.email}?subject=${encodeURIComponent("DMCA Takedown Notice")}&body=${encodeURIComponent(REPORT_BODY.replace(/\n/g, "\r\n"))}`;

export const Route = createFileRoute("/dmca-policy")({
  head: () => pageHead({ title: HEADING, description: INTRO, path: "/dmca-policy" }),
  component: () => (
    <InfoPage path="/dmca-policy" heading={HEADING} intro={INTRO}>
      <h2>1. Our policy</h2>
      <p>
        {BRAND.siteName} (<a href={`${SITE_ORIGIN}/`}>{`${SITE_ORIGIN}/`}</a>), operated by{" "}
        {C.company}, respects the intellectual property rights of others and expects the same from
        everyone who uses the site. We respond to clear notices of alleged copyright infringement
        that follow the US Digital Millennium Copyright Act (DMCA), 17 U.S.C. § 512. You can use
        this process wherever you live.
      </p>
      <p>
        It covers material on this site, such as product descriptions, reviews, images, screenshots,
        set files and downloads. We cannot remove material from websites we do not control.
      </p>

      <h2>2. Report infringement</h2>
      <p>
        Email your notice to <a href={`mailto:${C.email}`}>{C.email}</a> with the subject "DMCA
        Takedown Notice", or{" "}
        <a href={REPORT_HREF} data-testid="dmca-report">
          open a pre-filled report in your email app
        </a>{" "}
        and complete each point. Please report only work that you own or are authorised to act for.
      </p>

      <h2>3. What your notice must include</h2>
      <ul>
        <li>
          <strong>The original work:</strong> a description of the copyrighted work, with a link to
          it if it is online. If there are several works, a representative list.
        </li>
        <li>
          <strong>The material to remove:</strong> the exact page address (URL) on {BRAND.siteName}{" "}
          and enough detail for us to find it. The home page address alone is not enough.
        </li>
        <li>
          <strong>Your contact details:</strong> full name, postal address, phone number and email
          address.
        </li>
        <li>
          <strong>A good faith statement:</strong> "I have a good faith belief that the use of the
          material described above is not authorised by the copyright owner, its agent, or the law."
        </li>
        <li>
          <strong>An accuracy statement:</strong> "The information in this notice is accurate and,
          under penalty of perjury, I am the owner, or authorised to act on behalf of the owner, of
          an exclusive right that is allegedly infringed."
        </li>
        <li>
          <strong>Your signature:</strong> physical or electronic. Your full legal name typed at the
          end of the email is accepted.
        </li>
      </ul>

      <h2>4. What happens next</h2>
      <ul>
        <li>We review your notice and may ask for anything that is missing.</li>
        <li>
          If the notice is valid, we promptly remove the material or disable access to it, and let
          you know.
        </li>
        <li>
          Where someone else supplied the material, we take reasonable steps to tell them and may
          send them a copy of your notice, so they can respond.
        </li>
      </ul>

      <h2>5. Counter-notice</h2>
      <p>
        If your material was removed by mistake or because it was wrongly identified, you can email
        a counter-notice to <a href={`mailto:${C.email}`}>{C.email}</a> with the subject "DMCA
        Counter-Notice". Include:
      </p>
      <ul>
        <li>The material that was removed and the page address where it appeared.</li>
        <li>
          This statement: "I swear, under penalty of perjury, that I have a good faith belief that
          the material was removed or disabled as a result of mistake or misidentification."
        </li>
        <li>Your full name, postal address and phone number.</li>
        <li>
          A statement that you consent to the jurisdiction of the US Federal District Court for the
          district of your address or, if you live outside the United States, of any judicial
          district in which {C.company} may be found, and that you will accept service of process
          from the person who sent the original notice or their agent.
        </li>
        <li>Your physical or electronic signature.</li>
      </ul>
      <p>
        We send a valid counter-notice to the person who made the report. We may restore the
        material 10 to 14 business days after receiving it, unless they tell us that they have filed
        a court action to stop the infringement.
      </p>

      <h2>6. False reports</h2>
      <p>
        Under 17 U.S.C. § 512(f), anyone who knowingly makes a material misrepresentation in a
        notice or counter-notice may be liable for damages, including costs and legal fees. If you
        are unsure whether the material infringes your rights, or whether fair use applies, speak to
        a lawyer first. This page is general information, not legal advice.
      </p>

      <h2>7. Repeat infringers</h2>
      <p>
        In appropriate circumstances we close the accounts of users, and stop working with
        suppliers, who repeatedly infringe the copyright of others.
      </p>

      <h2>8. How we use your details</h2>
      <p>
        We use the details in a notice to handle the report, and may share them with the person who
        supplied the material or with authorities when the law requires it. See our{" "}
        <Link to="/privacy-policy">Privacy Policy</Link>.
      </p>

      <h2>9. Contact</h2>
      <p>
        Copyright reports: {C.company}, <a href={`mailto:${C.email}`}>{C.email}</a>. Please send
        notices by email, not Telegram, so there is a written record. For anything else, use our{" "}
        <Link to="/contact-us">contact page</Link>. See also our{" "}
        <Link to="/terms-and-conditions">Terms and Conditions</Link>.
      </p>
    </InfoPage>
  ),
});
