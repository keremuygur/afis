-- Afiş uygulaması: açılınca sunucuyu başlatır ve paneli açar, kapatılınca sunucuyu durdurur.
property klasor : "@KLASOR@"
property adres : "http://localhost:@PORT@"

on calisiyor()
	try
		do shell script "curl -s -m 2 " & adres & "/api/info | grep -q addresses"
		return true
	on error
		return false
	end try
end calisiyor

on ac()
	if not calisiyor() then
		do shell script "/bin/sh " & quoted form of (klasor & "/kurulum/mac-sunucu.sh") & " @PORT@ > " & quoted form of (klasor & "/gunluk.txt") & " 2>&1 &"
		repeat 40 times
			delay 0.25
			if calisiyor() then exit repeat
		end repeat
		if not calisiyor() then
			display alert "Afiş başlatılamadı" message "Ayrıntı: " & klasor & "/gunluk.txt" as critical
			return
		end if
	end if
	open location adres & "/yonetim"
end ac

on run
	ac()
end run

on reopen
	ac()
end reopen

on idle
	return 3600
end idle

on quit
	try
		do shell script "pkill -f " & quoted form of (klasor & "/kurulum/mac-sunucu[.]sh")
	end try
	continue quit
end quit
