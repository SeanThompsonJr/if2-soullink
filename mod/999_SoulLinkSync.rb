# =============================================================================
#  Soul-Link Sync  -  Pokémon Infinite Fusion 2: Hoenn
# =============================================================================
#  Drop this file in the game's  Data/Scripts  folder (high number = loads last).
#  It reads your current party and sends it to the Soul-Link Tracker website.
#
#  Trigger in-game: press the sync key on the map (default: F8 — see TRIGGER_KEY).
#  It ALWAYS writes Saves/soullink_party.json as a fallback, and ALSO tries a
#  direct HTTPS POST. If in-game HTTP is unavailable, run uploader.ps1 instead.
#
#  >>> THREE THINGS TO VERIFY ON YOUR INSTALL (marked CONFIRM below):
#      1. How the party is accessed ($player.party vs $Trainer.party).
#      2. How a fusion splits into head/body species (NB_POKEMON / ivars).
#      3. Which national-dex number a species maps to.
#  These differ slightly between Essentials versions; the code tries the common
#  paths and logs what it found so you can adjust quickly.
# =============================================================================

module SoulLinkSync
  # ---- CONFIG -------------------------------------------------------------
  SITE_URL    = "http://localhost:3000/api/sync"   # set to your Render URL in prod
  PUSH_TOKEN  = "sean-token-CHANGE-ME"             # your per-player token from the site
  TRIGGER_KEY = Input::F8 rescue 0x77              # F8; change if your build differs
  # Count of base species used by the fusion formula. CONFIRM: original IF = 420.
  # In Hoenn this is larger; check the constant in Data/Scripts (often NB_POKEMON).
  NB_POKEMON  = (defined?(NB_POKEMON) ? NB_POKEMON : 420)
  # ------------------------------------------------------------------------

  module_function

  def party
    # CONFIRM: newer Essentials uses $player; older uses $Trainer.
    return $player.party if defined?($player) && $player
    return $Trainer.party if defined?($Trainer) && $Trainer
    []
  end

  # National dex number for a species id/symbol.
  def national_dex(species)
    data = GameData::Species.get(species) rescue nil
    return species.to_i unless data
    # CONFIRM: id_number is the national dex no. in v20/v21.
    (data.respond_to?(:id_number) ? data.id_number : data.id).to_i
  rescue
    species.to_i
  end

  # Returns [head_dex, body_dex] or nil if not a fusion.
  def head_body(pkmn)
    # Path A: the Pokémon object exposes head/body directly (IF custom ivars).
    if pkmn.respond_to?(:isFusion?) ? pkmn.isFusion? : false
      h = (pkmn.respond_to?(:headID) ? pkmn.headID : pkmn.instance_variable_get(:@head))
      b = (pkmn.respond_to?(:bodyID) ? pkmn.bodyID : pkmn.instance_variable_get(:@body))
      return [national_dex(h), national_dex(b)] if h && b
    end
    # Path B: derive from the (national) dex number using the fusion formula.
    dex = national_dex(pkmn.species)
    if dex > NB_POKEMON
      head = dex / NB_POKEMON
      body = dex % NB_POKEMON
      return [head, body] if head > 0 && body > 0
    end
    nil
  rescue
    nil
  end

  def build_payload
    members = []
    party.each_with_index do |pkmn, i|
      next unless pkmn
      hb = head_body(pkmn)
      members << {
        "slot"     => i,
        "isFused"  => !hb.nil?,
        "headId"   => hb ? hb[0] : national_dex(pkmn.species),
        "bodyId"   => hb ? hb[1] : nil,
        "variant"  => nil, # art variant letter, if your build tracks one
        "nickname" => (pkmn.name rescue pkmn.species.to_s),
        "level"    => (pkmn.level rescue 1),
        "status"   => ((pkmn.respond_to?(:fainted?) && pkmn.fainted?) ? "fainted" : "alive"),
      }
    end
    { "token" => PUSH_TOKEN, "party" => members }
  end

  def to_json(obj)
    # Essentials bundles a JSON-ish serializer; fall back to a tiny encoder.
    return obj.to_json if obj.respond_to?(:to_json)
    encode(obj)
  end

  def encode(o)
    case o
    when Hash  then "{" + o.map { |k, v| "#{encode(k.to_s)}:#{encode(v)}" }.join(",") + "}"
    when Array then "[" + o.map { |v| encode(v) }.join(",") + "]"
    when nil   then "null"
    when true, false then o.to_s
    when Numeric then o.to_s
    else "\"#{o.to_s.gsub('\\', '\\\\').gsub('"', '\\"')}\""
    end
  end

  def write_file(json)
    dir = (System.data_directory rescue ".")
    path = File.join(dir, "soullink_party.json") rescue "soullink_party.json"
    File.open(path, "wb") { |f| f.write(json) }
    path
  rescue => e
    echoln("SoulLinkSync: could not write file: #{e.message}") rescue nil
    nil
  end

  def post_http(json)
    require "net/http"
    require "uri"
    uri = URI.parse(SITE_URL)
    http = Net::HTTP.new(uri.host, uri.port)
    http.use_ssl = (uri.scheme == "https")
    http.open_timeout = 5
    http.read_timeout = 5
    req = Net::HTTP::Post.new(uri.request_uri, "Content-Type" => "application/json")
    req.body = json
    res = http.request(req)
    res.code.to_i.between?(200, 299)
  rescue => e
    echoln("SoulLinkSync: HTTP failed (#{e.message}); use uploader.ps1 fallback.") rescue nil
    false
  end

  def sync
    json = to_json(build_payload)
    write_file(json)
    ok = post_http(json)
    msg = ok ? "Party synced to the tracker!" : "Saved locally — run uploader.ps1 to send."
    pbMessage(_INTL(msg)) rescue echoln(msg)
  rescue => e
    (pbMessage(_INTL("Soul-Link sync error: {1}", e.message)) rescue echoln(e.message))
  end
end

# --- bind the trigger key on the overworld -----------------------------------
class Scene_Map
  alias_method :soullink_update, :update unless method_defined?(:soullink_update)
  def update(*args)
    soullink_update(*args)
    if Input.trigger?(SoulLinkSync::TRIGGER_KEY) rescue false
      SoulLinkSync.sync
    end
  end
end
