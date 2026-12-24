/* Old French address: send visitors to the English site, keeping the section they asked for */
location.replace('../' + (/^#[a-z0-9-]+$/.test(location.hash) ? location.hash : ''));
